import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { contractKeys, contractNullableKeys, nullableKeys } from "@/test-utils/contract";
import { SETTINGS } from "@/test-utils/fixtures/shop";
import { shopQueryWrapper } from "@/test-utils/query";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));
const toastError = vi.fn();
vi.mock("@/lib/toast", () => ({ toast: { error: toastError, success: vi.fn() } }));

const {
  deletedShopSchema,
  platformShopSchema,
  platformShopDetailSchema,
  platformOrgListSchema,
  createShopFormSchema,
} = await import("../schema");
const orgActions = await import("../actions/platform-orgs.actions");
const actions = await import("../actions/platform-shops.actions");
const hooks = await import("../hooks/use-platform-shops");

const ORG = "3f1c2a4e-8b7d-4c6a-9e5f-1a2b3c4d5e6f";

describe("platform shops data", () => {
  beforeEach(() => vi.clearAllMocks());

  it("mirrors the API", () => {
    expect(Object.keys(platformShopSchema.shape).sort()).toEqual(
      contractKeys("/v1/platform/shops", "get", "items")
    );
  });

  it("mirrors the detail of one shop, which alone says whether it has transactions", () => {
    const keys = Object.keys(platformShopDetailSchema.shape).sort();
    expect(keys).toEqual(contractKeys("/v1/platform/shops/{id}", "get"));
    expect(keys).toEqual(contractKeys("/v1/platform/shops/{id}/status", "put"));
  });

  it("reads a shop detail from an API without the closing and showcase fields", () => {
    const { suspended_reason, suspended_at, ...older } = SETTINGS;
    expect(platformShopDetailSchema.parse({ ...older, has_transactions: false })).toMatchObject({
      suspended_reason: null,
      suspended_at: null,
      is_demo: false,
    });
  });

  it("mirrors the answer of deleting a shop", () => {
    const path = "/v1/platform/shops/{id}";
    expect(Object.keys(deletedShopSchema.shape).sort()).toEqual(contractKeys(path, "delete"));
    expect(nullableKeys(deletedShopSchema)).toEqual(contractNullableKeys(path, "delete"));
  });

  it("mirrors the org list of the API", () => {
    expect(Object.keys(platformOrgListSchema.shape.items.element.shape).sort()).toEqual(
      contractKeys("/v1/platform/orgs", "get", "items")
    );
  });

  it("reads the org list", async () => {
    apiData.mockResolvedValue({ items: [] });
    await orgActions.listPlatformOrgsAction();
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual(["/v1/platform/orgs", { method: "GET" }]);
  });

  it("needs a plan for a new shop", () => {
    const base = { org_id: ORG, slug: "toko-a", name: "Toko", owner_email: "", owner_name: "" };
    expect(createShopFormSchema.safeParse({ ...base, domain: "", plan_code: "" }).success).toBe(
      false
    );
    expect(
      createShopFormSchema.parse({ ...base, domain: "", plan_code: "multichannel" }).plan_code
    ).toBe("multichannel");
    expect(createShopFormSchema.safeParse({ ...base, domain: "", plan_code: "x" }).success).toBe(
      false
    );
  });

  it("lists and creates", async () => {
    apiData.mockResolvedValue({ items: [], total: 0 });
    await actions.listPlatformShopsAction({ page: 1, page_size: 20 });
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual([
      "/v1/platform/shops",
      { method: "GET", params: { page: 1, page_size: 20 } },
    ]);
    apiData.mockClear();
    apiData.mockResolvedValue({ items: [], total: 0 });
    await actions.listPlatformShopsAction({ page: 1, page_size: 20, org_id: ORG });
    expect(apiData.mock.calls[0][1].params).toEqual({ page: 1, page_size: 20, org_id: ORG });
    apiData.mockClear();
    apiData.mockResolvedValue(SETTINGS);
    await actions.createPlatformShopAction({
      org_id: ORG,
      slug: "toko",
      name: "Toko",
      plan_code: "mulai",
    });
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual([
      "/v1/platform/shops",
      {
        method: "POST",
        body: JSON.stringify({ org_id: ORG, slug: "toko", name: "Toko", plan_code: "mulai" }),
      },
    ]);
  });

  it.each([
    [{ org_id: "bukan-uuid" }, "org_id", "ID organisasi harus UUID"],
    [{ slug: "TK" }, "slug", "Slug 3–40 huruf kecil, angka, dan tanda -"],
    [{ slug: "-toko" }, "slug", "Slug 3–40 huruf kecil, angka, dan tanda -"],
    [{ slug: "toko--a" }, "slug", "Slug 3–40 huruf kecil, angka, dan tanda -"],
    [{ name: " " }, "name", "Nama toko wajib diisi"],
    [{ domain: "x y" }, "domain", "Domain tidak valid"],
    [{ owner_email: "bukan-email", owner_name: "Budi" }, "owner_email", "Email tidak valid"],
    [{ owner_email: "budi@x.id" }, "owner_name", "Nama pemilik wajib diisi jika email diisi"],
  ])("rejects %j", (over, path, message) => {
    const r = createShopFormSchema.safeParse({
      org_id: ORG,
      slug: "toko-a",
      name: "A",
      domain: "",
      owner_email: "",
      owner_name: "",
      plan_code: "mulai",
      ...over,
    });
    expect(r.error?.issues.find((i) => i.path[0] === path)?.message).toBe(message);
  });

  it("builds the body, dropping an empty domain and an absent owner", () => {
    const base = {
      slug: "toko-a",
      name: " A ",
      domain: "",
      owner_email: "",
      owner_name: "",
      plan_code: "mulai",
    };
    expect(createShopFormSchema.parse({ ...base, org_id: ` ${ORG} ` })).toEqual({
      org_id: ORG,
      slug: "toko-a",
      name: "A",
      plan_code: "mulai",
    });
    expect(createShopFormSchema.parse({ ...base, org_id: ORG, domain: "Toko.ID" })).toMatchObject({
      domain: "toko.id",
    });
    expect(
      createShopFormSchema.parse({
        ...base,
        org_id: ORG,
        owner_email: " budi@x.id ",
        owner_name: " Budi ",
      })
    ).toMatchObject({ owner_email: "budi@x.id", owner_name: "Budi" });
  });

  it("refreshes the list after a create and toasts a duplicate as-is", async () => {
    apiData.mockResolvedValue({ items: [], total: 0 });
    const { wrapper } = shopQueryWrapper();
    const params = { page: 1, page_size: 20 };
    const list = renderHook(() => hooks.usePlatformShops(params), { wrapper });
    await waitFor(() => expect(list.result.current.isSuccess).toBe(true));
    const create = renderHook(() => hooks.useCreatePlatformShop(), { wrapper });
    apiData.mockResolvedValueOnce(SETTINGS);
    await act(() =>
      create.result.current.mutateAsync({
        org_id: ORG,
        slug: "toko",
        name: "Toko",
        plan_code: "mulai",
      })
    );
    await waitFor(() => expect(apiData).toHaveBeenCalledTimes(3));
    const { ApiError } = await import("@mono/auth");
    apiData.mockRejectedValueOnce(new ApiError("Slug sudah dipakai", 409, 409));
    await act(() =>
      create.result.current
        .mutateAsync({ org_id: ORG, slug: "toko", name: "Toko", plan_code: "mulai" })
        .catch(() => {})
    );
    expect(toastError).toHaveBeenCalledWith("Slug sudah dipakai");
  });

  it("hands the owner's password to the caller and never caches it", async () => {
    const onCreated = vi.fn();
    const { wrapper, qc } = shopQueryWrapper();
    const create = renderHook(() => hooks.useCreatePlatformShop(onCreated), { wrapper });
    apiData.mockResolvedValueOnce({ ...SETTINGS, owner_temporary_password: "Rahasia-123" });
    await act(() =>
      create.result.current.mutateAsync({
        org_id: ORG,
        slug: "toko",
        name: "Toko",
        plan_code: "mulai",
        owner_email: "b@x.id",
        owner_name: "Budi",
      })
    );
    expect(onCreated).toHaveBeenCalledWith({ ownerName: "Budi", password: "Rahasia-123" });
    expect(create.result.current.data).toBeUndefined();
    expect(
      JSON.stringify(
        qc
          .getMutationCache()
          .getAll()
          .map((m) => m.state)
      )
    ).not.toContain("Rahasia-123");
  });

  it("treats a 502 with a shop id as created: refresh, tell the operator, no error throw", async () => {
    const { ApiError } = await import("@mono/auth");
    const onOwnerFailed = vi.fn();
    const { wrapper } = shopQueryWrapper();
    const create = renderHook(() => hooks.useCreatePlatformShop(undefined, onOwnerFailed), {
      wrapper,
    });
    apiData.mockRejectedValueOnce(
      new ApiError("Toko dibuat, tetapi pemilik belum bisa ditambahkan: x", 502, 502, undefined, {
        shop_id: "s1",
      })
    );
    await act(() =>
      create.result.current.mutateAsync({
        org_id: ORG,
        slug: "toko",
        name: "Toko",
        plan_code: "mulai",
      })
    );
    expect(onOwnerFailed).toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith(
      "Toko dibuat, tetapi pemilik belum bisa ditambahkan: x. Tambahkan pemilik lewat kartu Pemilik di detail toko itu."
    );
    apiData.mockRejectedValueOnce(new ApiError("Auth tidak tersedia", 503, 503));
    await act(() =>
      create.result.current
        .mutateAsync({ org_id: ORG, slug: "toko", name: "Toko", plan_code: "mulai" })
        .catch(() => {})
    );
    expect(onOwnerFailed).toHaveBeenCalledTimes(1);
    expect(toastError).toHaveBeenCalledWith("Auth tidak tersedia");
  });
});

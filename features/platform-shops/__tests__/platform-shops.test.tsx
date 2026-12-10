import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { contractKeys } from "@/test-utils/contract";
import { SETTINGS } from "@/test-utils/fixtures/shop";
import { shopQueryWrapper } from "@/test-utils/query";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));
const toastError = vi.fn();
vi.mock("@/lib/toast", () => ({ toast: { error: toastError, success: vi.fn() } }));

const { platformShopSchema, createShopFormSchema } = await import("../schema");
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

  it("lists and creates", async () => {
    apiData.mockResolvedValue({ items: [], total: 0 });
    await actions.listPlatformShopsAction({ page: 1, page_size: 20 });
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual([
      "/v1/platform/shops",
      { method: "GET", params: { page: 1, page_size: 20 } },
    ]);
    apiData.mockClear();
    apiData.mockResolvedValue(SETTINGS);
    await actions.createPlatformShopAction({ id: ORG, slug: "toko", name: "Toko" });
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual([
      "/v1/platform/shops",
      { method: "POST", body: JSON.stringify({ id: ORG, slug: "toko", name: "Toko" }) },
    ]);
  });

  it.each([
    [{ id: "bukan-uuid" }, "id", "ID organisasi harus UUID"],
    [{ slug: "TK" }, "slug", "Slug 3–40 huruf kecil, angka, dan tanda -"],
    [{ slug: "-toko" }, "slug", "Slug 3–40 huruf kecil, angka, dan tanda -"],
    [{ slug: "toko--a" }, "slug", "Slug 3–40 huruf kecil, angka, dan tanda -"],
    [{ name: " " }, "name", "Nama toko wajib diisi"],
    [{ domain: "x y" }, "domain", "Domain tidak valid"],
  ])("rejects %j", (over, path, message) => {
    const r = createShopFormSchema.safeParse({
      id: ORG,
      slug: "toko-a",
      name: "A",
      domain: "",
      ...over,
    });
    expect(r.error?.issues.find((i) => i.path[0] === path)?.message).toBe(message);
  });

  it("builds the body, dropping an empty domain", () => {
    expect(
      createShopFormSchema.parse({ id: ` ${ORG} `, slug: "toko-a", name: " A ", domain: "" })
    ).toEqual({ id: ORG, slug: "toko-a", name: "A" });
    expect(
      createShopFormSchema.parse({ id: ORG, slug: "toko-a", name: "A", domain: "Toko.ID" })
    ).toMatchObject({ domain: "toko.id" });
  });

  it("refreshes the list after a create and toasts a duplicate as-is", async () => {
    apiData.mockResolvedValue({ items: [], total: 0 });
    const { wrapper } = shopQueryWrapper();
    const params = { page: 1, page_size: 20 };
    const list = renderHook(() => hooks.usePlatformShops(params), { wrapper });
    await waitFor(() => expect(list.result.current.isSuccess).toBe(true));
    const create = renderHook(() => hooks.useCreatePlatformShop(), { wrapper });
    apiData.mockResolvedValueOnce(SETTINGS);
    await act(() => create.result.current.mutateAsync({ id: ORG, slug: "toko", name: "Toko" }));
    await waitFor(() => expect(apiData).toHaveBeenCalledTimes(3));
    const { ApiError } = await import("@mono/auth");
    apiData.mockRejectedValueOnce(new ApiError("Slug sudah dipakai", 409, 409));
    await act(() =>
      create.result.current.mutateAsync({ id: ORG, slug: "toko", name: "Toko" }).catch(() => {})
    );
    expect(toastError).toHaveBeenCalledWith("Slug sudah dipakai");
  });
});

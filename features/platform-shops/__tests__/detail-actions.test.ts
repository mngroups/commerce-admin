import { ApiError } from "@mono/auth";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PLANS, SUBSCRIPTION } from "@/test-utils/fixtures/plan";
import { SETTINGS } from "@/test-utils/fixtures/shop";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));
const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath }));

const actions = await import("../actions/platform-shops.actions");
const ID = "s1";

describe("platform shop detail actions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("reads one shop, and answers null for an unknown one", async () => {
    apiData.mockResolvedValue(SETTINGS);
    expect(await actions.getPlatformShopAction(ID)).toEqual(SETTINGS);
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual(["/v1/platform/shops/s1", { method: "GET" }]);
    apiData.mockRejectedValue(new ApiError("Toko tidak ditemukan", 404));
    expect(await actions.getPlatformShopAction(ID)).toBeNull();
    apiData.mockRejectedValue(new ApiError("Rusak", 500));
    await expect(actions.getPlatformShopAction(ID)).rejects.toThrow("Rusak");
  });

  it("reads the subscription and the plans", async () => {
    apiData.mockResolvedValue(SUBSCRIPTION);
    expect(await actions.getSubscriptionAction(ID)).toEqual(SUBSCRIPTION);
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual([
      "/v1/platform/shops/s1/subscription",
      { method: "GET" },
    ]);
    apiData.mockResolvedValue({ items: PLANS });
    expect(await actions.listPlansAction()).toEqual(PLANS);
  });

  it("starts and changes a subscription, keeping a null override in the body", async () => {
    apiData.mockResolvedValue(SUBSCRIPTION);
    const start = {
      plan_code: "tumbuh" as const,
      status: "active" as const,
      mall_fee_bps_override: null,
    };
    expect(await actions.startSubscriptionAction(ID, start)).toEqual({
      ok: true,
      data: SUBSCRIPTION,
    });
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual([
      "/v1/platform/shops/s1/subscription",
      { method: "POST", body: JSON.stringify(start) },
    ]);
    apiData.mockClear();
    await actions.changeSubscriptionAction(ID, { mall_fee_bps_override: null });
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual([
      "/v1/platform/shops/s1/subscription",
      { method: "PATCH", body: '{"mall_fee_bps_override":null}' },
    ]);
  });

  it("bills setup and opens a shop, keeping the API's refusal", async () => {
    apiData.mockResolvedValue({ items: [], setup_state: "waived" });
    const body = { split: false, extras: [{ description: "Foto", amount: 1000 }] };
    expect(await actions.createSetupInvoiceAction(ID, body)).toMatchObject({ ok: true });
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual([
      "/v1/platform/shops/s1/setup-invoice",
      { method: "POST", body: JSON.stringify(body) },
    ]);
    apiData.mockClear();
    apiData.mockRejectedValue(new ApiError("Setup belum lunas", 409, 409));
    expect(await actions.openShopAction(ID, {})).toMatchObject({
      ok: false,
      error: { message: "Setup belum lunas", status: 409 },
    });
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual([
      "/v1/platform/shops/s1/open",
      { method: "POST", body: "{}" },
    ]);
  });

  it("closes and reopens a shop", async () => {
    const shop = { ...SETTINGS, status: "suspended", has_transactions: false };
    apiData.mockResolvedValue(shop);
    expect(await actions.setPlatformShopStatusAction(ID, "suspended")).toEqual({
      ok: true,
      data: shop,
    });
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual([
      "/v1/platform/shops/s1/status",
      { method: "PUT", body: '{"status":"suspended"}' },
    ]);
    apiData.mockRejectedValue(new ApiError("Toko tidak ditemukan", 404, 404));
    expect(await actions.setPlatformShopStatusAction(ID, "active")).toMatchObject({
      ok: false,
      error: { message: "Toko tidak ditemukan", status: 404 },
    });
  });

  it("deletes a shop with its typed slug, then re-renders the layout's shop list", async () => {
    const deleted = { deleted: true, removed_members: 1, domain: null };
    apiData.mockResolvedValue(deleted);
    expect(await actions.deletePlatformShopAction(ID, "toko-contoh")).toEqual({
      ok: true,
      data: deleted,
    });
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual([
      "/v1/platform/shops/s1",
      { method: "DELETE", body: '{"confirm_slug":"toko-contoh"}' },
    ]);
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it("passes the API's refusal on and keeps the layout when a shop is not deleted", async () => {
    apiData.mockRejectedValue(new ApiError("Toko etalase tidak bisa dihapus", 409, 409));
    expect(await actions.deletePlatformShopAction(ID, "toko-contoh")).toMatchObject({
      ok: false,
      error: { message: "Toko etalase tidak bisa dihapus", status: 409 },
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

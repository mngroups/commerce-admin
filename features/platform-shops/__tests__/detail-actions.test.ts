import { ApiError } from "@mono/auth";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PLANS, SUBSCRIPTION } from "@/test-utils/fixtures/plan";
import { SETTINGS } from "@/test-utils/fixtures/shop";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));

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
});

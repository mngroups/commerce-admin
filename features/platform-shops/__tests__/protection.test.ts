import { beforeEach, describe, expect, it, vi } from "vitest";

import { contractKeys, contractNullableKeys, nullableKeys } from "@/test-utils/contract";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));

const { protectionSchema, shopRefundSchema, shopRefundListSchema } = await import(
  "../protection-schema"
);
const actions = await import("../actions/platform-shops.actions");

const PROTECTION = "/v1/platform/shops/{id}/protection";
const REFUNDS = "/v1/platform/shops/{id}/refunds";

describe("protection data", () => {
  beforeEach(() => vi.clearAllMocks());

  it("mirrors the API", () => {
    expect(Object.keys(protectionSchema.shape).sort()).toEqual(contractKeys(PROTECTION, "get"));
    expect(nullableKeys(protectionSchema)).toEqual(contractNullableKeys(PROTECTION, "get"));
    expect(Object.keys(shopRefundSchema.shape).sort()).toEqual(
      contractKeys(REFUNDS, "get", "items")
    );
    expect(Object.keys(shopRefundListSchema.shape).sort()).toEqual(contractKeys(REFUNDS, "get"));
  });

  it("calls the operator endpoints", async () => {
    apiData.mockResolvedValue(null);
    await actions.getProtectionAction("a b");
    await actions.setProtectionAction("s1", { action: "freeze", note: "n" });
    await actions.listShopRefundsAction("s1", { page: 2, page_size: 10 });
    await actions.retryRefundAction("r1");
    await actions.settleRefundAction("r1", "ok");
    expect(apiData.mock.calls.map((c) => c.slice(0, 2))).toEqual([
      ["/v1/platform/shops/a%20b/protection", { method: "GET" }],
      [
        "/v1/platform/shops/s1/protection",
        { method: "POST", body: JSON.stringify({ action: "freeze", note: "n" }) },
      ],
      ["/v1/platform/shops/s1/refunds", { method: "GET", params: { page: 2, page_size: 10 } }],
      ["/v1/platform/refunds/r1/retry", { method: "POST" }],
      ["/v1/platform/refunds/r1/settle", { method: "POST", body: JSON.stringify({ note: "ok" }) }],
    ]);
  });
});

import { describe, expect, it } from "vitest";

import { contractKeys } from "@/test-utils/contract";
import { SHOP_PLAN } from "@/test-utils/fixtures/plan";

import { planLimitsSchema, shopPlanSchema, staffUsageSchema } from "../schema";

describe("shop plan schema mirrors the API", () => {
  it("top level, limits and unlocks", () => {
    expect(Object.keys(shopPlanSchema.shape).sort()).toEqual(contractKeys("/v1/shop/plan", "get"));
    expect(Object.keys(planLimitsSchema.shape).sort()).toEqual([
      "custom_domain",
      "customer_export",
      "marketplace_channels",
      "max_products",
      "max_staff",
      "themes",
      "vouchers",
    ]);
    expect(shopPlanSchema.parse(SHOP_PLAN)).toEqual(SHOP_PLAN);
  });

  it("staff usage", () => {
    expect(Object.keys(staffUsageSchema.shape).sort()).toEqual(
      contractKeys("/v1/shop/plan/staff", "get")
    );
  });

  it("accepts a shop without a plan", () => {
    const none = {
      ...SHOP_PLAN,
      plan: null,
      status: null,
      current_period_end: null,
      mall_fee_bps: null,
    };
    expect(shopPlanSchema.parse(none)).toEqual(none);
  });
});

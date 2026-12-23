import { describe, expect, it } from "vitest";
import { shopBrandSchema } from "@/lib/shop-logo";
import { contractKeys } from "@/test-utils/contract";
import { SHOP_PLAN } from "@/test-utils/fixtures/plan";
import { planLimitsSchema, shopPlanSchema, staffUsageSchema } from "../schema";

describe("shop plan schema mirrors the API", () => {
  it("top level, limits and unlocks", () => {
    expect(Object.keys(shopPlanSchema.shape).sort()).toEqual(contractKeys("/v1/shop/plan", "get"));
    expect(Object.keys(planLimitsSchema.shape).sort()).toEqual([
      "ai_visibility",
      "custom_domain",
      "custom_logo",
      "customer_export",
      "marketplace_channels",
      "max_products",
      "max_staff",
      "seo_overrides",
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

describe("shop brand schema", () => {
  it("mirrors the API", () => {
    expect(Object.keys(shopBrandSchema.shape)).toEqual(contractKeys("/v1/shop/brand", "get"));
  });
});

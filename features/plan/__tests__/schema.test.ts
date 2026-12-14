import { describe, expect, it } from "vitest";

import { contractKeys } from "@/test-utils/contract";
import { SHOP_PLAN } from "@/test-utils/fixtures/plan";

import { planLimitsSchema, shopPlanSchema } from "../schema";

describe("shop plan schema mirrors the API", () => {
  it("top level, limits and unlocks", () => {
    expect(Object.keys(shopPlanSchema.shape).sort()).toEqual(contractKeys("/v1/shop/plan", "get"));
    expect(Object.keys(planLimitsSchema.shape).sort()).toEqual(
      ["custom_domain", "marketplace_channels", "max_products", "max_staff", "themes"].sort()
    );
    expect(shopPlanSchema.parse(SHOP_PLAN)).toEqual(SHOP_PLAN);
  });

  it("accepts a shop without a plan", () => {
    const none = {
      ...SHOP_PLAN,
      plan: null,
      status: null,
      current_period_end: null,
      mall_fee_bps: null,
      limits: null,
      unlocks: { more_products: null, custom_domain: null },
    };
    expect(shopPlanSchema.parse(none)).toEqual(none);
  });
});

import { PLAN_FEATURE_KEYS } from "@mono/commerce";
import { describe, expect, it } from "vitest";
import openapi from "@/contract/openapi.json";
import { shopBrandSchema } from "@/lib/shop-logo";
import { contractKeys } from "@/test-utils/contract";
import { SHOP_PLAN } from "@/test-utils/fixtures/plan";
import { planLimitsSchema, shopPlanSchema, staffUsageSchema } from "../schema";

describe("shop plan schema mirrors the API", () => {
  it("top level, limits and unlocks", () => {
    expect(Object.keys(shopPlanSchema.shape).sort()).toEqual(contractKeys("/v1/shop/plan", "get"));
    expect(Object.keys(planLimitsSchema.shape).sort()).toEqual([
      "ads_report",
      "ai_visibility",
      "analytics_advanced",
      "catalog_feed",
      "custom_domain",
      "custom_logo",
      "customer_export",
      "marketplace_channels",
      "max_products",
      "max_staff",
      "seo_overrides",
      "server_events",
      "themes",
      "vouchers",
    ]);
    expect(shopPlanSchema.parse(SHOP_PLAN)).toEqual(SHOP_PLAN);
  });

  it("features mirror the contract's item keys and catalog", () => {
    const item = shopPlanSchema.shape.features.element;
    const data =
      openapi.paths["/v1/shop/plan"].get.responses["200"].content["application/json"].schema
        .properties.data.properties.features.items;
    expect(Object.keys(item.shape).sort()).toEqual(Object.keys(data.properties).sort());
    expect(data.properties.key.enum).toEqual(PLAN_FEATURE_KEYS);
    expect(SHOP_PLAN.features.map((f) => f.key)).toEqual(PLAN_FEATURE_KEYS);
  });

  it("staff usage", () => {
    expect(Object.keys(staffUsageSchema.shape).sort()).toEqual(
      contractKeys("/v1/shop/plan/staff", "get")
    );
  });

  it("accepts a shop being prepared", () => {
    const setup = { ...SHOP_PLAN, status: "setup" };
    expect(shopPlanSchema.parse(setup)).toEqual(setup);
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

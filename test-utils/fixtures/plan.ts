import { PLAN_FEATURES, type PlanFeatureKey } from "@mono/commerce";
import type { ShopPlan } from "@/features/plan/schema";
import type { Plan, Subscription } from "@/features/platform-shops/subscription-schema";

/** The feature catalog as the API serves it: `held` keys are had, the rest unlock on `unlockedBy`. */
export function planFeatures(
  held: readonly PlanFeatureKey[],
  unlockedBy: string | null = "Omza Tumbuh"
): ShopPlan["features"] {
  return PLAN_FEATURES.map((f) => {
    const has = held.includes(f.key);
    return { ...f, has, unlocked_by: has ? null : unlockedBy };
  });
}

export const SHOP_PLAN: ShopPlan = {
  plan: { code: "mulai", name: "Omza Mulai", monthly_price: 199000 },
  status: "trial",
  current_period_end: "2027-01-15T04:00:00.000Z",
  billing_cycle: "monthly",
  agreed_annual_price: null,
  prepaid_until: null,
  ends_at: null,
  mall_fee_bps: 300,
  limits: {
    max_products: 100,
    max_staff: 1,
    custom_domain: false,
    vouchers: false,
    customer_export: false,
    custom_logo: false,
    themes: 1,
    marketplace_channels: 0,
    seo_overrides: false,
    ai_visibility: false,
    analytics_advanced: false,
    ads_report: false,
    server_events: false,
    catalog_feed: false,
  },
  limits_plan_name: "Omza Mulai",
  usage: { products: 42 },
  unlocks: {
    more_products: "Omza Tumbuh",
    custom_domain: "Omza Tumbuh",
    more_staff: "Omza Tumbuh",
    vouchers: "Omza Tumbuh",
    customer_export: "Omza Tumbuh",
    custom_logo: "Omza Multi-channel",
  },
  features: planFeatures([]),
  single_shop: false,
};

/** A plan with everything the seller screens can lock. */
export const OPEN_PLAN: ShopPlan = {
  ...SHOP_PLAN,
  plan: { code: "tumbuh", name: "Omza Tumbuh", monthly_price: 549000 },
  limits: {
    max_products: 1000,
    max_staff: 5,
    custom_domain: true,
    vouchers: true,
    customer_export: true,
    custom_logo: false,
    themes: null,
    marketplace_channels: 0,
    seo_overrides: true,
    ai_visibility: true,
    analytics_advanced: true,
    ads_report: true,
    server_events: true,
    catalog_feed: true,
  },
  limits_plan_name: "Omza Tumbuh",
  unlocks: {
    more_products: "Omza Multi-channel",
    custom_domain: null,
    more_staff: "Omza Multi-channel",
    vouchers: null,
    customer_export: null,
    custom_logo: "Omza Multi-channel",
  },
  features: planFeatures(
    PLAN_FEATURES.map((f) => f.key).filter((k) => k !== "custom_logo"),
    "Omza Multi-channel"
  ),
};

export const SUBSCRIPTION: Subscription = {
  id: "sub1",
  plan_code: "mulai",
  status: "trial",
  setup_state: "paid",
  opened_at: null,
  opened_unpaid: null,
  current_period_start: "2026-12-15T04:00:00.000Z",
  current_period_end: "2027-01-15T04:00:00.000Z",
  activated_at: null,
  agreed_monthly_price: 179000,
  agreed_annual_price: 1790000,
  agreed_setup_price: 750000,
  billing_cycle: "monthly",
  prepaid_until: null,
  ends_at: null,
  credit_balance: 0,
  mall_fee_bps_override: null,
  effective_mall_fee_bps: 300,
  created_by: "Operator MN",
  created_at: "2026-12-15T04:00:00.000Z",
};

const LIMITS = {
  themes: 1,
  marketplace_channels: 0,
  max_staff: 1,
  custom_logo: false,
  seo_overrides: false,
  ai_visibility: false,
  analytics_advanced: false,
  ads_report: false,
  server_events: false,
  catalog_feed: false,
};
export const PLANS: Plan[] = [
  {
    code: "mulai",
    name: "Omza Mulai",
    monthly_price: 199000,
    annual_price: 1990000,
    setup_price: 0,
    price_from: false,
    setup_from: false,
    recommended: false,
    shop_count: 1,
    updated_at: "2026-12-15T04:00:00.000Z",
    mall_fee_bps: 300,
    limits: {
      ...LIMITS,
      max_products: 100,
      custom_domain: false,
      vouchers: false,
      customer_export: false,
    },
    active: true,
  },
  {
    code: "tumbuh",
    name: "Omza Tumbuh",
    monthly_price: 399000,
    annual_price: null,
    setup_price: 500000,
    price_from: false,
    setup_from: false,
    recommended: true,
    shop_count: 0,
    updated_at: "2026-12-15T04:00:00.000Z",
    mall_fee_bps: 200,
    limits: {
      ...LIMITS,
      ai_visibility: true,
      ads_report: true,
      max_products: 1000,
      custom_domain: true,
      vouchers: true,
      customer_export: true,
    },
    active: true,
  },
];

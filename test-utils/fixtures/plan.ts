import type { ShopPlan } from "@/features/plan/schema";
import type { Plan, Subscription } from "@/features/platform-shops/subscription-schema";

export const SHOP_PLAN: ShopPlan = {
  plan: { code: "mulai", name: "Omza Mulai", monthly_price: 199000 },
  status: "trial",
  current_period_end: "2027-01-15T04:00:00.000Z",
  mall_fee_bps: 300,
  limits: {
    max_products: 100,
    max_staff: 1,
    custom_domain: false,
    themes: 1,
    marketplace_channels: 0,
  },
  usage: { products: 42 },
  unlocks: { more_products: "Omza Tumbuh", custom_domain: "Omza Tumbuh" },
  single_shop: false,
};

export const SUBSCRIPTION: Subscription = {
  id: "sub1",
  plan_code: "mulai",
  status: "trial",
  current_period_start: "2026-12-15T04:00:00.000Z",
  current_period_end: "2027-01-15T04:00:00.000Z",
  activated_at: null,
  mall_fee_bps_override: null,
  effective_mall_fee_bps: 300,
  created_by: "Operator MN",
  created_at: "2026-12-15T04:00:00.000Z",
};

const LIMITS = { themes: 1, marketplace_channels: 0, max_staff: 1 };
export const PLANS: Plan[] = [
  {
    code: "mulai",
    name: "Omza Mulai",
    monthly_price: 199000,
    setup_price: 0,
    mall_fee_bps: 300,
    limits: { ...LIMITS, max_products: 100, custom_domain: false },
    active: true,
  },
  {
    code: "tumbuh",
    name: "Omza Tumbuh",
    monthly_price: 399000,
    setup_price: 500000,
    mall_fee_bps: 200,
    limits: { ...LIMITS, max_products: 1000, custom_domain: true },
    active: true,
  },
];

import type { PlanChange, PlanView } from "@/features/platform-plans/schema";

const LIMITS = {
  max_products: 100,
  max_staff: 2,
  themes: 1,
  marketplace_channels: 0,
  custom_domain: false,
  vouchers: false,
  customer_export: false,
  custom_logo: false,
  analytics_advanced: false,
  seo_overrides: false,
  server_events: false,
  catalog_feed: false,
  ai_visibility: false,
  ads_report: false,
};

export const MULAI: PlanView = {
  code: "mulai",
  name: "Omza Mulai",
  monthly_price: 179000,
  annual_price: null,
  setup_price: 1000000,
  price_from: false,
  setup_from: false,
  recommended: false,
  mall_fee_bps: 300,
  limits: LIMITS,
  active: true,
  shop_count: 3,
  updated_at: "2026-12-26T03:00:00.000Z",
};

export const TUMBUH: PlanView = {
  ...MULAI,
  code: "tumbuh",
  name: "Omza Tumbuh",
  monthly_price: 549000,
  annual_price: 5490000,
  setup_price: 3500000,
  setup_from: true,
  recommended: true,
  mall_fee_bps: 200,
  limits: { ...LIMITS, max_products: 1000, max_staff: 5, themes: null, custom_domain: true },
  shop_count: 2,
};

export const MULTI: PlanView = {
  ...MULAI,
  code: "multichannel",
  name: "Omza Multi-channel",
  monthly_price: 1500000,
  setup_price: 5000000,
  price_from: true,
  setup_from: true,
  limits: { ...LIMITS, max_products: null, max_staff: null, themes: null },
  active: false,
  shop_count: 0,
};

export const PLAN_VIEWS: PlanView[] = [MULAI, TUMBUH, MULTI];

export const CHANGES: PlanChange[] = [
  {
    id: "c2",
    actor: "Operator Dua",
    before: { monthly_price: 199000, annual_price: null, limits: { max_products: null } },
    after: { monthly_price: 179000, annual_price: 1790000, limits: { max_products: 100 } },
    created_at: "2026-12-26T05:00:00.000Z",
  },
  {
    id: "c1",
    actor: "Operator Satu",
    before: { brand_new_key: 1, limits: { marketplace_channels: 0 } },
    after: { brand_new_key: { a: 2 }, limits: { marketplace_channels: 3 } },
    created_at: "2026-12-25T05:00:00.000Z",
  },
];

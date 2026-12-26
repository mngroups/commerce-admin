import { shopPlanFeatureSchema } from "@mono/commerce";
import { z } from "zod";

export const PLAN_CODES = ["mulai", "tumbuh", "multichannel"] as const;
export const SUBSCRIPTION_STATUSES = ["setup", "trial", "active", "past_due", "cancelled"] as const;
export const BILLING_CYCLES = ["monthly", "annual"] as const;
export type PlanCode = (typeof PLAN_CODES)[number];
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

/** A plan's limits; null = unlimited. */
export const planLimitsSchema = z.object({
  max_products: z.number().nullable(),
  max_staff: z.number().nullable(),
  custom_domain: z.boolean(),
  vouchers: z.boolean(),
  customer_export: z.boolean(),
  custom_logo: z.boolean(),
  themes: z.number().nullable(),
  marketplace_channels: z.number().nullable(),
  /** Per-product SEO title and description (stage 3); defaults for an API without it. */
  seo_overrides: z.boolean().default(false),
  /** Store info, product FAQ and the AI crawler report (GEO); defaults for an API without it. */
  ai_visibility: z.boolean().default(false),
  /** Advanced analytics (stage 2); defaults for an API without it. */
  analytics_advanced: z.boolean().default(false),
  /** Ads report (ad, campaign and source performance); defaults for an API without it. */
  ads_report: z.boolean().default(false),
  /** Conversions API tokens; defaults for an API without it. */
  server_events: z.boolean().default(false),
  /** Google and Meta catalog feeds; defaults for an API without it. */
  catalog_feed: z.boolean().default(false),
});
export type PlanLimits = z.infer<typeof planLimitsSchema>;

/** GET /v1/shop/plan: the shop's current plan, its usage and what would lift its limits. */
export const shopPlanSchema = z.object({
  plan: z
    .object({ code: z.enum(PLAN_CODES), name: z.string(), monthly_price: z.number() })
    .nullable(),
  status: z.enum(SUBSCRIPTION_STATUSES).nullable(),
  current_period_end: z.string().nullable(),
  /** Yearly billing and ending; defaults for an API without them. */
  billing_cycle: z.enum(BILLING_CYCLES).nullable().default("monthly"), // null: no subscription
  agreed_annual_price: z.number().nullable().default(null),
  prepaid_until: z.string().nullable().default(null),
  ends_at: z.string().nullable().default(null),
  mall_fee_bps: z.number().nullable(),
  /** Null only when nothing limits the shop; without a plan they are the cheapest plan's. */
  limits: planLimitsSchema.nullable(),
  /** The plan the limits come from. */
  limits_plan_name: z.string().nullable(),
  usage: z.object({ products: z.number() }),
  unlocks: z.object({
    more_products: z.string().nullable(),
    custom_domain: z.string().nullable(),
    more_staff: z.string().nullable(),
    vouchers: z.string().nullable(),
    customer_export: z.string().nullable(),
    custom_logo: z.string().nullable(),
  }),
  /** Every plan feature in catalog order: the one source for the Paket page and the locks. */
  features: z.array(shopPlanFeatureSchema),
  single_shop: z.boolean(),
});
export type ShopPlan = z.infer<typeof shopPlanSchema>;

/** GET /v1/shop/plan/staff; `max: null` = unlimited, `used: null` = not known right now. */
export const staffUsageSchema = z.object({
  max: z.number().nullable(),
  used: z.number().nullable(),
});
export type StaffUsage = z.infer<typeof staffUsageSchema>;

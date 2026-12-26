import { z } from "zod";

import { invoiceSchema } from "@/features/billing/schema";

import { BILLING_CYCLES, PLAN_CODES, SUBSCRIPTION_STATUSES } from "@/features/plan/schema";
import { planListSchema, planViewSchema } from "@/features/platform-plans/schema";

/** Where a shop's setup bill stands; `none` = not billed yet, `waived` = nothing to pay. */
export const SETUP_STATES = ["none", "unpaid", "partial", "paid", "waived"] as const;
export type SetupState = (typeof SETUP_STATES)[number];

/** GET/POST/PATCH /v1/platform/shops/{id}/subscription (GET answers null without one). */
export const subscriptionSchema = z.object({
  id: z.string(),
  plan_code: z.enum(PLAN_CODES),
  status: z.enum(SUBSCRIPTION_STATUSES),
  /** Missing from an API without setup: the screens then say and offer nothing about it. */
  setup_state: z.enum(SETUP_STATES).optional(),
  /** When the shop was opened: by "Buka toko", or a direct start or restart. */
  opened_at: z.string().nullable().default(null),
  /** "Buka toko" was pressed before setup was paid; `false` does not mean it is paid now. */
  opened_unpaid: z.boolean().nullable().default(null),
  current_period_start: z.string(),
  /** Null when an active subscription has no period end to show. */
  current_period_end: z.string().nullable(),
  activated_at: z.string().nullable(),
  /** What this shop pays, whatever the plan costs now; missing from an older API. */
  agreed_monthly_price: z.number().optional(),
  agreed_annual_price: z.number().nullable().optional(),
  agreed_setup_price: z.number().optional(),
  billing_cycle: z.enum(BILLING_CYCLES).default("monthly"),
  prepaid_until: z.string().nullable().default(null),
  /** When the subscription closes the shop; defaults for an API without ending. */
  ends_at: z.string().nullable().default(null),
  /** Unused yearly money kept for later invoices; defaults for an API without it. */
  credit_balance: z.number().default(0),
  mall_fee_bps_override: z.number().nullable(),
  effective_mall_fee_bps: z.number(),
  created_by: z.string(),
  created_at: z.string(),
});
export type Subscription = z.infer<typeof subscriptionSchema>;

/** GET /v1/platform/plans item. */
export const planSchema = planViewSchema;
export { planListSchema };
export type Plan = z.infer<typeof planSchema>;

export type StartSubscriptionBody = {
  plan_code: Plan["code"];
  status: "trial" | "active";
  mall_fee_bps_override: number | null;
  agreed_monthly_price?: number;
  agreed_annual_price?: number | null;
  agreed_setup_price?: number;
};
export type ChangeSubscriptionBody = {
  status?: "active" | "cancelled";
  mall_fee_bps_override?: number | null;
};

/** POST /v1/platform/shops/{id}/setup-invoice: the lines beyond the agreed setup price. */
export type SetupExtra = { description: string; amount: number };
export type SetupInvoiceBody = { split: boolean; extras: SetupExtra[] };
/** The new drafts (one, or two halves); none when there was nothing to bill. */
export const setupInvoiceResultSchema = z.object({
  items: z.array(invoiceSchema),
  setup_state: z.enum(SETUP_STATES),
});
export type SetupInvoiceResult = z.infer<typeof setupInvoiceResultSchema>;

/** POST /v1/platform/shops/{id}/open. */
export type OpenShopBody = { accept_unpaid?: true };

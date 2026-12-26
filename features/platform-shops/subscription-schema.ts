import { z } from "zod";

import { PLAN_CODES, SUBSCRIPTION_STATUSES } from "@/features/plan/schema";
import { planListSchema, planViewSchema } from "@/features/platform-plans/schema";

/** GET/POST/PATCH /v1/platform/shops/{id}/subscription (GET answers null without one). */
export const subscriptionSchema = z.object({
  id: z.string(),
  plan_code: z.enum(PLAN_CODES),
  status: z.enum(SUBSCRIPTION_STATUSES),
  current_period_start: z.string(),
  current_period_end: z.string(),
  activated_at: z.string().nullable(),
  /** What this shop pays, whatever the plan costs now; missing from an older API. */
  agreed_monthly_price: z.number().optional(),
  agreed_annual_price: z.number().nullable().optional(),
  agreed_setup_price: z.number().optional(),
  billing_cycle: z.enum(["monthly", "annual"]).default("monthly"),
  prepaid_until: z.string().nullable().default(null),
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

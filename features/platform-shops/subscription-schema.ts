import { z } from "zod";

import { PLAN_CODES, planLimitsSchema, SUBSCRIPTION_STATUSES } from "@/features/plan/schema";

/** GET/POST/PATCH /v1/platform/shops/{id}/subscription (GET answers null without one). */
export const subscriptionSchema = z.object({
  id: z.string(),
  plan_code: z.enum(PLAN_CODES),
  status: z.enum(SUBSCRIPTION_STATUSES),
  current_period_start: z.string(),
  current_period_end: z.string(),
  activated_at: z.string().nullable(),
  mall_fee_bps_override: z.number().nullable(),
  effective_mall_fee_bps: z.number(),
  created_by: z.string(),
  created_at: z.string(),
});
export type Subscription = z.infer<typeof subscriptionSchema>;

/** GET /v1/platform/plans item. */
export const planSchema = z.object({
  code: z.enum(PLAN_CODES),
  name: z.string(),
  monthly_price: z.number(),
  setup_price: z.number(),
  mall_fee_bps: z.number(),
  limits: planLimitsSchema,
  active: z.boolean(),
});
export const planListSchema = z.object({ items: z.array(planSchema) });
export type Plan = z.infer<typeof planSchema>;

export type StartSubscriptionBody = {
  plan_code: Plan["code"];
  status: "trial" | "active";
  mall_fee_bps_override: number | null;
};
export type ChangeSubscriptionBody = {
  status?: "active" | "cancelled";
  mall_fee_bps_override?: number | null;
};

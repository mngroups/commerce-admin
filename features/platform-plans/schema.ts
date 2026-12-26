import { z } from "zod";

import { PLAN_CODES, planLimitsSchema } from "@/features/plan/schema";

/**
 * GET /v1/platform/plans items, GET and PATCH /v1/platform/plans/{code}. The defaults cover an
 * API that does not send the newer fields yet.
 */
export const planViewSchema = z.object({
  code: z.enum(PLAN_CODES),
  name: z.string(),
  monthly_price: z.number(),
  /** Null = the yearly price is in the proposal. */
  annual_price: z.number().nullable().default(null),
  setup_price: z.number(),
  price_from: z.boolean().default(false),
  setup_from: z.boolean().default(false),
  recommended: z.boolean().default(false),
  mall_fee_bps: z.number(),
  limits: planLimitsSchema,
  active: z.boolean(),
  /** Shops whose current subscription is on the plan. */
  shop_count: z.number().default(0),
  /** Sent back as `expected_updated_at` when saving. */
  updated_at: z.string().default(""),
});
export const planListSchema = z.object({ items: z.array(planViewSchema) });
export type PlanView = z.infer<typeof planViewSchema>;

/** `before`/`after` stay open: a key this app does not know must not break the history. */
const changedValues = z.record(z.string(), z.unknown());

export const planChangeSchema = z.object({
  id: z.string(),
  actor: z.string(),
  before: changedValues,
  after: changedValues,
  created_at: z.string(),
});
export const planChangeListSchema = z.object({ items: z.array(planChangeSchema) });
export type PlanChange = z.infer<typeof planChangeSchema>;

/** The limits an operator may set; `null` = unlimited. */
export const COUNT_LIMITS = ["max_products", "max_staff", "themes"] as const;
export type CountLimit = (typeof COUNT_LIMITS)[number];

/** PATCH body: only what changed. `marketplace_channels` is refused by the API. */
export type PlanValues = {
  monthly_price?: number;
  annual_price?: number | null;
  setup_price?: number;
  price_from?: boolean;
  setup_from?: boolean;
  recommended?: boolean;
  active?: boolean;
  mall_fee_bps?: number;
  limits?: Partial<Record<CountLimit, number | null>> & Record<string, number | boolean | null>;
};
export type PlanPatchBody = PlanValues & { expected_updated_at: string };

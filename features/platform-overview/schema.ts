import { z } from "zod";

import { PLAN_CODES, SUBSCRIPTION_STATUSES } from "@/features/plan/schema";

/** GET /v1/platform/overview: the MN operator's numbers about every shop. */
export const platformOverviewSchema = z.object({
  total_shops: z.number(),
  shops_by_plan: z.array(
    z.object({
      plan_code: z.enum(PLAN_CODES),
      status: z.enum(SUBSCRIPTION_STATUSES),
      count: z.number(),
    })
  ),
  new_shops_this_month: z.number(),
  trials_ending: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      plan_code: z.enum(PLAN_CODES),
      period_end: z.string(),
    })
  ),
  overdue_invoices: z.object({ count: z.number(), total: z.number() }),
  /** null when the owners could not be looked up (auth unreachable). */
  shops_without_owner: z.array(z.object({ id: z.string(), name: z.string() })).nullable(),
});
export type PlatformOverview = z.infer<typeof platformOverviewSchema>;

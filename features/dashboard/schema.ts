import { CHANNEL_TYPES } from "@mono/commerce";
import { z } from "zod";

/** GET /v1/dashboard. */
export const dashboardSchema = z.object({
  orders_today: z.number(),
  awaiting_payment: z.number(),
  ready_to_ship: z.number(),
  revenue_month: z.number(),
  revenue_by_channel: z.array(
    z.object({ channel_type: z.enum(CHANNEL_TYPES), amount: z.number() })
  ),
});

export type Dashboard = z.infer<typeof dashboardSchema>;

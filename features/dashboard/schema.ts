import { CHANNEL_TYPES, ORDER_STATUSES } from "@mono/commerce";
import { z } from "zod";

/** GET /v1/dashboard. */
export const dashboardSchema = z.object({
  orders_today: z.number(),
  awaiting_payment: z.number(),
  // Default: an API from before COD sends none.
  awaiting_confirmation: z.number().default(0),
  ready_to_ship: z.number(),
  revenue_month: z.number(),
  revenue_prev_month: z.number(),
  orders_month: z.number(),
  orders_prev_month: z.number(),
  revenue_daily: z.array(z.object({ date: z.string(), amount: z.number() })),
  revenue_by_channel: z.array(
    z.object({ channel_type: z.enum(CHANNEL_TYPES), amount: z.number() })
  ),
  low_stock: z.array(
    z.object({
      product_id: z.string(),
      product_name: z.string(),
      sku: z.string(),
      available: z.number(),
    })
  ),
  recent_orders: z.array(
    z.object({
      id: z.string(),
      number: z.string(),
      status: z.enum(ORDER_STATUSES),
      total: z.number(),
      buyer_name: z.string(),
      created_at: z.string(),
    })
  ),
});

export type Dashboard = z.infer<typeof dashboardSchema>;

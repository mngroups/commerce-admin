import { CHANNEL_TYPES, LEDGER_TYPES, ORDER_STATUSES } from "@mono/commerce";
import { z } from "zod";

const statusSchema = z.enum(ORDER_STATUSES);
const channelSchema = z.object({ id: z.string(), type: z.enum(CHANNEL_TYPES), name: z.string() });

/** GET /v1/orders, one item. */
export const orderListItemSchema = z.object({
  id: z.string(),
  number: z.string(),
  status: statusSchema,
  channel: channelSchema,
  buyer_name: z.string(),
  total: z.number(),
  created_at: z.string(),
});
export const orderListSchema = z.object({ items: z.array(orderListItemSchema), total: z.number() });

export const ORDER_SOURCES = ["seller", "buyer", "system", "channel"] as const;

/** GET /v1/orders/{id}; also the body every order action answers with. */
export const orderSchema = orderListItemSchema.extend({
  external_order_id: z.string().nullable(),
  buyer: z.object({
    email: z.string().nullable(),
    name: z.string().nullable(),
    phone: z.string().nullable(),
  }),
  address: z.record(z.string(), z.unknown()),
  subtotal: z.number(),
  discount_amount: z.number(),
  voucher_code: z.string().nullable(),
  shipping_cost: z.number(),
  tax_amount: z.number(),
  payment: z.object({
    method: z.string(),
    expires_at: z.string().nullable(),
    paid_at: z.string().nullable(),
  }),
  shipment: z.object({
    courier: z.string(),
    service: z.string(),
    tracking_number: z.string().nullable(),
  }),
  lines: z.array(
    z.object({
      variant_id: z.string(),
      product_name: z.string(),
      variant_label: z.string(),
      sku: z.string(),
      unit_price: z.number(),
      qty: z.number(),
      line_total: z.number(),
    })
  ),
  history: z.array(
    z.object({
      from_status: statusSchema.nullable(),
      to_status: statusSchema,
      source: z.enum(ORDER_SOURCES),
      actor: z.string(),
      note: z.string(),
      created_at: z.string(),
    })
  ),
  ledger: z.array(
    z.object({ type: z.enum(LEDGER_TYPES), amount: z.number(), occurred_at: z.string() })
  ),
});

export type OrderListItem = z.infer<typeof orderListItemSchema>;
export type OrderList = z.infer<typeof orderListSchema>;
export type Order = z.infer<typeof orderSchema>;
export type OrderStatus = Order["status"];

export type OrderListParams = {
  status?: OrderStatus;
  channel_id?: string;
  search?: string;
  page: number;
  page_size: number;
};
export type ShipBody = { courier?: string; tracking_number: string };
export type CancelBody = { reason: string; refunded: boolean };

export type OrderActionKind = "confirm" | "check" | "ship" | "complete" | "cancel";

const DIRECT_CHANNELS = new Set<string>(["own_store", "mall"]);

/**
 * What the seller may do next, mirroring commerce-api's state machine for source `seller`.
 * A marketplace order is paid and finished on the marketplace; the seller only ships it.
 * The API still decides, so a refusal is shown as-is.
 */
export function availableActions(
  order: Pick<Order, "status" | "channel" | "payment">
): OrderActionKind[] {
  const direct = DIRECT_CHANNELS.has(order.channel.type);
  // A gateway order is confirmed by the gateway; the seller can only ask it again.
  const pay: OrderActionKind = order.payment.method === "manual_transfer" ? "confirm" : "check";
  switch (order.status) {
    case "pending_payment":
      return direct ? [pay, "cancel"] : [];
    case "expired":
      return direct ? [pay] : [];
    case "paid":
    case "processing":
      return direct ? ["ship", "cancel"] : ["ship"];
    case "shipped":
      return direct ? ["complete"] : [];
    default:
      return [];
  }
}

/** The address as display lines, from its known keys; anything else is ignored. */
export function formatAddress(address: Record<string, unknown>): string[] {
  const text = (key: string) => {
    const value = address[key];
    return typeof value === "string" && value.trim() ? value.trim() : null;
  };
  const join = (sep: string, ...keys: string[]) => keys.map(text).filter(Boolean).join(sep) || null;
  return [
    text("recipient"),
    text("phone"),
    text("line1"),
    text("line2"),
    join(", ", "district", "city"),
    join(" ", "province", "postal_code"),
  ].filter((line): line is string => line !== null);
}

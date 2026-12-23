import { CHANNEL_TYPES, LEDGER_TYPES, ORDER_STATUSES, REFUND_STATUSES } from "@mono/commerce";
import { z } from "zod";

import { courierRateSchema, pickupSchema } from "@/features/shop/schema";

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
  // Default: an API from before COD sends none.
  payment_method: z.string().default(""),
  created_at: z.string(),
});
export const orderListSchema = z.object({ items: z.array(orderListItemSchema), total: z.number() });

export const COURIER_STATUSES = [
  "booking",
  "pending",
  "picked_up",
  "in_transit",
  "delivered",
  "returning",
  "failed",
  "returned",
] as const;
/** The order's latest courier booking. */
export const orderCourierSchema = z.object({
  status: z.enum(COURIER_STATUSES),
  courier_code: z.string(),
  service_code: z.string(),
  cost: z.number(),
  tracking_url: z.string().nullable(),
  failure: z.string().nullable(),
  mode: z.enum(["sandbox", "live"]),
});
export type OrderCourier = z.infer<typeof orderCourierSchema>;

/** GET /v1/orders/{id}/courier/rates */
export const orderRatesSchema = z.object({
  rates: z.array(courierRateSchema),
  /** What the buyer picked at checkout; null at the flat rate. */
  chosen: courierRateSchema.pick({ courier_code: true, service_code: true }).nullable(),
  pickup: pickupSchema,
});
export type OrderRates = z.infer<typeof orderRatesSchema>;

export const ORDER_SOURCES = ["seller", "buyer", "system", "channel"] as const;

/** The refund Omza makes to the buyer when a protected order is cancelled. */
export const orderRefundSchema = z.object({
  status: z.enum(REFUND_STATUSES),
  amount: z.number(),
  failure: z.string().nullable(),
  updated_at: z.string(),
});
export type OrderRefund = z.infer<typeof orderRefundSchema>;

/** GET /v1/orders/{id}; also the body every order action answers with. */
export const orderSchema = orderListItemSchema.extend({
  external_order_id: z.string().nullable(),
  /** COD orders only: how this buyer's number did in the shop before. */
  buyer_history: z.object({ completed: z.number(), refused: z.number() }).nullable().default(null),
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
  // Defaults: an API from before couriers sends neither.
  courier: orderCourierSchema.nullable().default(null),
  can_book: z.boolean().default(false),
  // Defaults: an API from before buyer protection sends none of these.
  /** False for a shop in its masa awal: the order ships through a booked courier only. */
  can_ship_manually: z.boolean().default(true),
  /** Ship before this moment or the order is cancelled and refunded; null when not protected. */
  ship_deadline_at: z.string().nullable().default(null),
  buyer_protected: z.boolean().default(false),
  refund: orderRefundSchema.nullable().default(null),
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

export type OrderActionKind =
  | "accept"
  | "reject"
  | "confirm"
  | "check"
  | "book"
  | "ship"
  | "cancel_courier"
  | "check_courier"
  | "link_courier"
  | "complete"
  | "received"
  | "refund"
  | "cancel";

const DIRECT_CHANNELS = new Set<string>(["own_store", "mall"]);
const ON_THE_WAY = new Set<OrderCourier["status"]>(["picked_up", "in_transit"]);

/**
 * What the seller may do next, mirroring commerce-api's state machine for source `seller`.
 * A marketplace order is paid and finished on the marketplace; the seller only ships it.
 * The API still decides, so a refusal is shown as-is.
 */
export function availableActions(
  order: Pick<
    Order,
    "status" | "channel" | "payment" | "courier" | "can_book" | "can_ship_manually"
  >
): OrderActionKind[] {
  const kinds = baseActions(order);
  return order.can_ship_manually ? kinds : kinds.filter((kind) => kind !== "ship");
}

function baseActions(
  order: Pick<Order, "status" | "channel" | "payment" | "courier" | "can_book">
): OrderActionKind[] {
  const direct = DIRECT_CHANNELS.has(order.channel.type);
  if (order.payment.method === "cod") return codActions(order);
  // A gateway order is confirmed by the gateway; the seller can only ask it again.
  const pay: OrderActionKind = order.payment.method === "manual_transfer" ? "confirm" : "check";
  switch (order.status) {
    case "pending_payment":
      return direct ? [pay, "cancel"] : [];
    case "expired":
      return direct ? [pay] : [];
    case "paid":
    case "processing":
      if (!direct) return ["ship"];
      // Not known whether a courier is coming, and there is no number to ask about: the seller
      // looks in Biteship, then names it or gives up on it.
      if (order.courier?.status === "booking") return ["link_courier", "cancel_courier"];
      if (order.courier?.status === "pending") return ["cancel_courier", "check_courier", "cancel"];
      return order.can_book ? ["book", "ship", "cancel"] : ["ship", "cancel"];
    case "shipped":
      if (!direct) return [];
      return order.courier && ON_THE_WAY.has(order.courier.status)
        ? ["check_courier", "complete"]
        : ["complete"];
    case "returning":
      return direct ? ["received"] : [];
    case "returned":
      return direct ? ["refund"] : [];
    default:
      return [];
  }
}

/**
 * A COD order: the seller accepts or rejects it, then only a booked courier carries it, which
 * collects the cash. No manual tracking number, no hand completion, nothing to refund.
 */
function codActions(order: Pick<Order, "status" | "courier" | "can_book">): OrderActionKind[] {
  switch (order.status) {
    case "awaiting_confirmation":
      return ["accept", "reject"];
    case "processing":
      if (order.courier?.status === "booking") return ["link_courier", "cancel_courier"];
      if (order.courier?.status === "pending") return ["cancel_courier", "check_courier", "cancel"];
      return order.can_book ? ["book", "cancel"] : ["cancel"];
    case "shipped":
      return order.courier && ON_THE_WAY.has(order.courier.status) ? ["check_courier"] : [];
    case "returning":
      return ["received"];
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

const labelPartySchema = z.object({
  name: z.string(),
  phone: z.string(),
  address: z.string(),
  postal_code: z.string(),
});

/** `GET /v1/orders/:id/courier/label`: Biteship's own PDF, or the facts to print our own. */
export const shippingLabelSchema = z.discriminatedUnion("source", [
  z.object({ source: z.literal("biteship"), url: z.string() }),
  z.object({
    source: z.literal("omza"),
    label: z.object({
      shop_name: z.string(),
      order_number: z.string(),
      tracking_number: z.string(),
      courier: z.string(),
      service: z.string(),
      sender: labelPartySchema,
      receiver: labelPartySchema,
      items: z.array(z.object({ name: z.string(), qty: z.number() })),
      weight_grams: z.number(),
      cod_amount: z.number(),
      note: z.string().nullable(),
    }),
  }),
]);
export type ShippingLabel = z.infer<typeof shippingLabelSchema>;
export type OwnLabel = Extract<ShippingLabel, { source: "omza" }>["label"];

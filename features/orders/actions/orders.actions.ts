"use server";

import { wrapServerAction } from "@mono/auth";

import type { ServiceChoice } from "@/features/shop/schema";
import { apiData } from "@/lib/api";

import {
  type CancelBody,
  type Order,
  type OrderList,
  type OrderListParams,
  type OrderRates,
  orderListSchema,
  orderRatesSchema,
  orderSchema,
  type ShipBody,
  type ShippingLabel,
  shippingLabelSchema,
} from "../schema";

const orderPath = (id: string) => `/v1/orders/${encodeURIComponent(id)}`;

const post = (id: string, action: string, body?: unknown) =>
  wrapServerAction(() =>
    apiData(
      `${orderPath(id)}/${action}`,
      { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) },
      orderSchema
    )
  );

export async function listOrdersAction(params: OrderListParams): Promise<OrderList> {
  return apiData("/v1/orders", { method: "GET", params }, orderListSchema);
}

export async function getOrderAction(id: string): Promise<Order> {
  return apiData(orderPath(id), { method: "GET" }, orderSchema);
}

export async function confirmPaymentAction(id: string) {
  return post(id, "confirm-payment");
}

/** Asks the gateway (Xendit or Midtrans) whether the order was paid; a paid order is confirmed. */
export async function checkPaymentAction(id: string) {
  return post(id, "payment/check");
}

/** "Terima pesanan" on a COD order: its stock is sold and a courier can be booked. */
export async function acceptOrderAction(id: string) {
  return post(id, "accept");
}

export async function shipOrderAction(id: string, body: ShipBody) {
  return post(id, "ship", body);
}

export async function completeOrderAction(id: string) {
  return post(id, "complete");
}

export async function cancelOrderAction(id: string, body: CancelBody) {
  return post(id, "cancel", body);
}

export async function receiveReturnAction(id: string) {
  return post(id, "received");
}

export async function refundOrderAction(id: string) {
  return post(id, "refund");
}

export async function getCourierRatesAction(id: string): Promise<OrderRates> {
  return apiData(`${orderPath(id)}/courier/rates`, { method: "GET" }, orderRatesSchema);
}

export async function bookCourierAction(id: string, choice: ServiceChoice) {
  return post(id, "courier", choice);
}

export async function checkCourierAction(id: string) {
  return post(id, "courier/check");
}

/** Names the Biteship order of a booking whose answer got lost. */
export async function linkCourierAction(id: string, externalId: string) {
  return post(id, "courier/link", { external_id: externalId });
}

export async function cancelCourierAction(id: string) {
  return wrapServerAction(() =>
    apiData(`${orderPath(id)}/courier`, { method: "DELETE" }, orderSchema)
  );
}

/** The order's shipping label: Biteship's PDF link, or the facts to print our own. */
export async function getShippingLabelAction(id: string): Promise<ShippingLabel> {
  return apiData(`${orderPath(id)}/courier/label`, { method: "GET" }, shippingLabelSchema);
}

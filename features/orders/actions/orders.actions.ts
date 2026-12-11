"use server";

import { wrapServerAction } from "@mono/auth";

import { apiData } from "@/lib/api";

import {
  type CancelBody,
  type Order,
  type OrderList,
  type OrderListParams,
  orderListSchema,
  orderSchema,
  type ShipBody,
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

/** Asks the gateway (Xendit) whether the order was paid; a paid order is confirmed. */
export async function checkPaymentAction(id: string) {
  return post(id, "payment/check");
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

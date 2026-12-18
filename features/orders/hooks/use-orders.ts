"use client";

import { unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { ServiceChoice } from "@/features/shop/schema";
import { shopKey, useShopId } from "@/features/shop/shop-context";
import { toast } from "@/lib/toast";

import {
  acceptOrderAction,
  bookCourierAction,
  cancelCourierAction,
  cancelOrderAction,
  checkCourierAction,
  checkPaymentAction,
  completeOrderAction,
  confirmPaymentAction,
  getCourierRatesAction,
  getOrderAction,
  linkCourierAction,
  listOrdersAction,
  receiveReturnAction,
  refundOrderAction,
  shipOrderAction,
} from "../actions/orders.actions";
import type { CancelBody, OrderListParams, OrderStatus, ShipBody } from "../schema";

export const ORDERS_KEY = "orders";

export function useOrders(params: OrderListParams) {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, ORDERS_KEY, "list", params),
    queryFn: () => listOrdersAction(params),
    staleTime: 0,
    placeholderData: (prev) => prev,
  });
}

/** How many orders have this status: a one-row list read for its total. */
export function useOrderCount(status: OrderStatus) {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, ORDERS_KEY, "count", status),
    queryFn: () => listOrdersAction({ page: 1, page_size: 1, status }),
    select: (list) => list.total,
    staleTime: 30_000,
  });
}

export function useOrder(id: string) {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, ORDERS_KEY, "detail", id),
    queryFn: () => getOrderAction(id),
  });
}

/** Live prices for this order's route, asked only while the booking form is open. */
export function useCourierRates(id: string, enabled: boolean) {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, "courier-rates", id),
    queryFn: () => getCourierRatesAction(id),
    enabled,
    staleTime: 0,
    gcTime: 0,
  });
}

/** Steps that need nothing but the order. */
const SIMPLE_ACTIONS = {
  accept: (id: string) => acceptOrderAction(id),
  confirm: (id: string) => confirmPaymentAction(id),
  check: (id: string) => checkPaymentAction(id),
  complete: (id: string) => completeOrderAction(id),
  check_courier: (id: string) => checkCourierAction(id),
  cancel_courier: (id: string) => cancelCourierAction(id),
  received: (id: string) => receiveReturnAction(id),
  refund: (id: string) => refundOrderAction(id),
};

export type OrderActionVars =
  | { id: string; kind: keyof typeof SIMPLE_ACTIONS }
  | { id: string; kind: "book"; choice: ServiceChoice }
  | { id: string; kind: "link_courier"; externalId: string }
  | { id: string; kind: "ship"; body: ShipBody }
  | { id: string; kind: "cancel"; body: CancelBody };

async function runOrderAction(vars: OrderActionVars) {
  switch (vars.kind) {
    case "book":
      return unwrapServerAction(await bookCourierAction(vars.id, vars.choice));
    case "link_courier":
      return unwrapServerAction(await linkCourierAction(vars.id, vars.externalId));
    case "ship":
      return unwrapServerAction(await shipOrderAction(vars.id, vars.body));
    case "cancel":
      return unwrapServerAction(await cancelOrderAction(vars.id, vars.body));
    default:
      return unwrapServerAction(await SIMPLE_ACTIONS[vars.kind](vars.id));
  }
}

/**
 * One mutation for every order action, so a page can disable all of them while one runs.
 * It refetches the order and the dashboard even on a refusal: a 409 usually means the
 * order moved on (paid elsewhere, stock gone), and the seller should see where it is now.
 */
export function useOrderAction() {
  const shopId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: OrderActionVars) => runOrderAction(vars),
    onError: (error) => toast.error(getErrorMessage(error)),
    onSettled: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: shopKey(shopId, ORDERS_KEY) }),
        qc.invalidateQueries({ queryKey: shopKey(shopId, "dashboard") }),
      ]),
  });
}

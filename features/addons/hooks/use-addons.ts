"use client";

import { unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { shopKey, useShopId } from "@/features/shop/shop-context";
import { payWithSnap } from "@/lib/payments/snap";
import { toast } from "@/lib/toast";

import {
  buyAddonAction,
  cancelPurchaseAction,
  getAddonAction,
  getCatalogAction,
  getPurchaseAction,
  listPurchasesAction,
  payPurchaseAction,
} from "../actions/addons.actions";
import type { PageParams, Purchase } from "../schema";

export const ADDONS_KEY = "addons";

export function useCatalog() {
  const shopId = useShopId();
  return useQuery({ queryKey: shopKey(shopId, ADDONS_KEY, "catalog"), queryFn: getCatalogAction });
}

export function useAddon(code: string) {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, ADDONS_KEY, "addon", code),
    queryFn: () => getAddonAction(code),
  });
}

export function usePurchases(params: PageParams) {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, ADDONS_KEY, "purchases", params),
    queryFn: () => listPurchasesAction(params),
    placeholderData: (prev) => prev,
  });
}

export function usePurchase(id: string) {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, ADDONS_KEY, "purchase", id),
    queryFn: () => getPurchaseAction(id),
  });
}

function usePurchaseMutation<A, R>(fn: (arg: A) => Promise<R>) {
  const shopId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => qc.invalidateQueries({ queryKey: shopKey(shopId, ADDONS_KEY) }),
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

export const useBuyAddon = () =>
  usePurchaseMutation(
    async ({ code, answers }: { code: string; answers: Record<string, unknown> }) =>
      unwrapServerAction(await buyAddonAction(code, answers))
  );

export const usePayPurchase = () =>
  usePurchaseMutation(async (id: string) => unwrapServerAction(await payPurchaseAction(id)));

export const useCancelPurchase = () =>
  usePurchaseMutation(async (id: string) => unwrapServerAction(await cancelPurchaseAction(id)));

/**
 * Pays a purchase's invoice in the Snap popup (or on the gateway's page), then refetches: the
 * webhook, not the popup, marks it paid.
 */
export function usePayInSnap() {
  const shopId = useShopId();
  const qc = useQueryClient();
  return (invoice: Purchase["invoice"]) =>
    payWithSnap(invoice.popup, invoice.payment_url, {
      onDone: () => void qc.invalidateQueries({ queryKey: shopKey(shopId, ADDONS_KEY) }),
    });
}

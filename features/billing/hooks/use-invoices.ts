"use client";

import { useQuery } from "@tanstack/react-query";

import { shopKey, useShopId } from "@/features/shop/shop-context";

import { getInvoiceAction, listInvoicesAction } from "../actions/billing.actions";
import type { InvoiceListParams } from "../schema";

export const INVOICES_KEY = "invoices";

export function useInvoices(params: InvoiceListParams) {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, INVOICES_KEY, params),
    queryFn: () => listInvoicesAction(params),
    staleTime: 0,
    placeholderData: (prev) => prev,
  });
}

/** One invoice, fetched by id so a deep link works even when it is not on the current page. */
export function useInvoice(id: string | null) {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, INVOICES_KEY, "detail", id),
    queryFn: () => getInvoiceAction(id as string),
    enabled: id !== null,
  });
}

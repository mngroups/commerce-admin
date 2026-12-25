"use client";

import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { shopKey, useShopId } from "@/features/shop/shop-context";
import { toast } from "@/lib/toast";

import { getInvoiceAction, listInvoicesAction, payInvoiceAction } from "../actions/billing.actions";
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

/**
 * "Bayar": asks the API for a live link (renewing an expired one). Settled either way, the
 * invoices refetch: a refusal usually means it was paid meanwhile.
 */
export function usePayInvoice() {
  const shopId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => payInvoiceAction(id),
    onError: (error) => toast.error(getErrorMessage(error)),
    onSettled: () => qc.invalidateQueries({ queryKey: shopKey(shopId, INVOICES_KEY) }),
  });
}

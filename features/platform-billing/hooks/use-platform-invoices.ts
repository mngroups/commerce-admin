"use client";

import { unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { Invoice } from "@/features/billing/schema";
import { shopKey, useShopId } from "@/features/shop/shop-context";
import { toast } from "@/lib/toast";

import {
  addAdjustmentAction,
  buildDraftsAction,
  deleteLineAction,
  getAttentionAction,
  getPlatformInvoiceAction,
  issueInvoiceAction,
  listPlatformInvoicesAction,
  voidInvoiceAction,
} from "../actions/platform-billing.actions";
import type { PlatformInvoiceListParams } from "../schema";

/** Keyed under the operator's active org: the permission to see these belongs to it. */
export const PLATFORM_INVOICES_KEY = "platform-invoices";

export function usePlatformInvoices(params: PlatformInvoiceListParams) {
  const orgId = useShopId();
  return useQuery({
    queryKey: shopKey(orgId, PLATFORM_INVOICES_KEY, "list", params),
    queryFn: () => listPlatformInvoicesAction(params),
    staleTime: 0,
    placeholderData: (prev) => prev,
  });
}

export function useAttention() {
  const orgId = useShopId();
  return useQuery({
    queryKey: shopKey(orgId, PLATFORM_INVOICES_KEY, "attention"),
    queryFn: () => getAttentionAction(),
    staleTime: 0,
  });
}

export function usePlatformInvoice(id: string | null) {
  const orgId = useShopId();
  return useQuery({
    queryKey: shopKey(orgId, PLATFORM_INVOICES_KEY, "detail", id),
    queryFn: () => getPlatformInvoiceAction(id as string),
    enabled: id !== null,
    // Operators act on what this shows: a payment or a colleague may have changed it.
    staleTime: 0,
  });
}

export function useBuildDrafts() {
  const orgId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => unwrapServerAction(await buildDraftsAction()),
    onSuccess: () => qc.invalidateQueries({ queryKey: shopKey(orgId, PLATFORM_INVOICES_KEY) }),
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

type InvoiceChange =
  | { kind: "add"; description: string; amount: number }
  | { kind: "delete"; lineId: string }
  | { kind: "issue" }
  | { kind: "void" };

async function runChange(id: string, change: InvoiceChange): Promise<Invoice> {
  switch (change.kind) {
    case "add":
      return unwrapServerAction(
        await addAdjustmentAction(id, { description: change.description, amount: change.amount })
      );
    case "delete":
      return unwrapServerAction(await deleteLineAction(id, change.lineId));
    case "issue":
      return unwrapServerAction(await issueInvoiceAction(id));
    default:
      return unwrapServerAction(await voidInvoiceAction(id));
  }
}

/** Every change answers the whole invoice: store it as the detail, refresh lists and attention. */
export function useChangeInvoice(id: string) {
  const orgId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (change: InvoiceChange) => runChange(id, change),
    onSuccess: (invoice) => {
      qc.setQueryData(shopKey(orgId, PLATFORM_INVOICES_KEY, "detail", id), invoice);
      void qc.invalidateQueries({ queryKey: shopKey(orgId, PLATFORM_INVOICES_KEY, "list") });
      void qc.invalidateQueries({ queryKey: shopKey(orgId, PLATFORM_INVOICES_KEY, "attention") });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
      // A refusal usually means the invoice changed meanwhile: show what it is now.
      void qc.invalidateQueries({ queryKey: shopKey(orgId, PLATFORM_INVOICES_KEY) });
    },
  });
}

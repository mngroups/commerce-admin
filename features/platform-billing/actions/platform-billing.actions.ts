"use server";

import { wrapServerAction } from "@mono/auth";

import { apiData } from "@/lib/api";

import {
  type Attention,
  attentionSchema,
  draftResultSchema,
  type PlatformInvoiceList,
  type PlatformInvoiceListParams,
  platformInvoiceListSchema,
  platformInvoiceSchema,
} from "../schema";

const BILLING = "/v1/platform/billing";
const invoicePath = (id: string) => `${BILLING}/invoices/${encodeURIComponent(id)}`;

export async function listPlatformInvoicesAction(
  params: PlatformInvoiceListParams
): Promise<PlatformInvoiceList> {
  return apiData(`${BILLING}/invoices`, { method: "GET", params }, platformInvoiceListSchema);
}

export async function getPlatformInvoiceAction(id: string) {
  return apiData(invoicePath(id), { method: "GET" }, platformInvoiceSchema);
}

export async function getAttentionAction(): Promise<Attention> {
  return apiData(`${BILLING}/attention`, { method: "GET" }, attentionSchema);
}

/** Builds or refreshes this month's drafts (the monthly job, run by hand). */
export async function buildDraftsAction() {
  return wrapServerAction(() =>
    apiData(`${BILLING}/drafts`, { method: "POST", body: "{}" }, draftResultSchema)
  );
}

export async function addAdjustmentAction(
  id: string,
  body: { description: string; amount: number }
) {
  return wrapServerAction(() =>
    apiData(
      `${invoicePath(id)}/lines`,
      { method: "POST", body: JSON.stringify(body) },
      platformInvoiceSchema
    )
  );
}

export async function deleteLineAction(id: string, lineId: string) {
  return wrapServerAction(() =>
    apiData(
      `${invoicePath(id)}/lines/${encodeURIComponent(lineId)}`,
      { method: "DELETE" },
      platformInvoiceSchema
    )
  );
}

export async function issueInvoiceAction(id: string) {
  return wrapServerAction(() =>
    apiData(`${invoicePath(id)}/issue`, { method: "POST" }, platformInvoiceSchema)
  );
}

export async function voidInvoiceAction(id: string) {
  return wrapServerAction(() =>
    apiData(`${invoicePath(id)}/void`, { method: "POST" }, platformInvoiceSchema)
  );
}

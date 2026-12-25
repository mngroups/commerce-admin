"use server";

import { apiData } from "@/lib/api";

import {
  type Invoice,
  type InvoiceList,
  type InvoiceListParams,
  invoiceListSchema,
  invoiceSchema,
} from "../schema";

const INVOICES = "/v1/shop/billing/invoices";

export async function listInvoicesAction(params: InvoiceListParams): Promise<InvoiceList> {
  return apiData(INVOICES, { method: "GET", params }, invoiceListSchema);
}

export async function getInvoiceAction(id: string): Promise<Invoice> {
  return apiData(`${INVOICES}/${encodeURIComponent(id)}`, { method: "GET" }, invoiceSchema);
}

/** A live payment link for an issued invoice; the API renews an expired one. */
export async function payInvoiceAction(id: string): Promise<Invoice> {
  return apiData(`${INVOICES}/${encodeURIComponent(id)}/pay`, { method: "POST" }, invoiceSchema);
}

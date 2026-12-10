"use server";

import { wrapServerAction } from "@mono/auth";

import { apiData } from "@/lib/api";

import {
  type CustomerDetail,
  type CustomerList,
  type CustomerListParams,
  customerDetailSchema,
  customerListSchema,
} from "../schema";

const customerPath = (buyerId: string) => `/v1/customers/${encodeURIComponent(buyerId)}`;

export async function listCustomersAction(params: CustomerListParams): Promise<CustomerList> {
  return apiData("/v1/customers", { method: "GET", params }, customerListSchema);
}

export async function getCustomerAction(buyerId: string): Promise<CustomerDetail> {
  return apiData(customerPath(buyerId), { method: "GET" }, customerDetailSchema);
}

export async function updateCustomerNoteAction(buyerId: string, note: string) {
  return wrapServerAction(() =>
    apiData(
      customerPath(buyerId),
      { method: "PATCH", body: JSON.stringify({ note }) },
      customerDetailSchema
    )
  );
}

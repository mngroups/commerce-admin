"use server";

import { wrapServerAction } from "@mono/auth";

import { apiData } from "@/lib/api";

import {
  type VoucherBody,
  type VoucherList,
  type VoucherListParams,
  type VoucherPatch,
  voucherListSchema,
  voucherSchema,
} from "../schema";

const VOUCHERS = "/v1/vouchers";

export async function listVouchersAction(params: VoucherListParams): Promise<VoucherList> {
  return apiData(VOUCHERS, { method: "GET", params }, voucherListSchema);
}

export async function createVoucherAction(body: VoucherBody) {
  return wrapServerAction(() =>
    apiData(VOUCHERS, { method: "POST", body: JSON.stringify(body) }, voucherSchema)
  );
}

export async function updateVoucherAction(id: string, body: VoucherPatch) {
  return wrapServerAction(() =>
    apiData(
      `${VOUCHERS}/${encodeURIComponent(id)}`,
      { method: "PATCH", body: JSON.stringify(body) },
      voucherSchema
    )
  );
}

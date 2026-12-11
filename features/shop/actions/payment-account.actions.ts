"use server";

import { ApiError, wrapServerAction } from "@mono/auth";

import { apiData } from "@/lib/api";

import { type PaymentAccountForm, type PaymentAccountState, paymentAccountSchema } from "../schema";

const PATH = "/v1/shop/payment-account";

/** 503 means the API has no `PAYMENT_CREDENTIALS_KEY`: the card shows "belum tersedia". */
export async function getPaymentAccountAction(): Promise<PaymentAccountState> {
  try {
    return {
      available: true,
      account: await apiData(PATH, { method: "GET" }, paymentAccountSchema),
    };
  } catch (error) {
    if (error instanceof ApiError && error.status === 503) return { available: false };
    throw error;
  }
}

export async function connectPaymentAccountAction(keys: PaymentAccountForm) {
  return wrapServerAction(() =>
    apiData(
      PATH,
      { method: "PUT", body: JSON.stringify({ provider: "xendit", ...keys }) },
      paymentAccountSchema
    )
  );
}

export async function disconnectPaymentAccountAction() {
  return wrapServerAction(() => apiData(PATH, { method: "DELETE" }, paymentAccountSchema));
}

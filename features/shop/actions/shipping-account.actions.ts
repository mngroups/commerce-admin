"use server";

import { ApiError, wrapServerAction } from "@mono/auth";

import { apiData } from "@/lib/api";

import {
  type BiteshipPlanForm,
  type CodSettings,
  type ConnectShippingForm,
  type ShippingDetailsForm,
  type ShippingState,
  shippingSettingsSchema,
  type TryCourierForm,
  tryCourierResultSchema,
} from "../schema";

const PATH = "/v1/shop/shipping-account";

const write = (method: "PUT" | "PATCH" | "DELETE", body?: unknown) =>
  wrapServerAction(() =>
    apiData(
      PATH,
      { method, body: body === undefined ? undefined : JSON.stringify(body) },
      shippingSettingsSchema
    )
  );

/** 503 means the API cannot keep keys (no `PAYMENT_CREDENTIALS_KEY`): the card is hidden. */
export async function getShippingAccountAction(): Promise<ShippingState> {
  try {
    return {
      available: true,
      settings: await apiData(PATH, { method: "GET" }, shippingSettingsSchema),
    };
  } catch (error) {
    if (error instanceof ApiError && error.status === 503) return { available: false };
    throw error;
  }
}

export async function connectShippingAction(form: ConnectShippingForm) {
  return write("PUT", form);
}

export async function updateShippingAction(form: ShippingDetailsForm) {
  return write("PATCH", form);
}

/** Turns cash on delivery on or off; the API refuses it on a test key. */
export async function updateCodAction(cod: CodSettings) {
  return write("PATCH", { cod });
}

export async function disconnectShippingAction() {
  return write("DELETE");
}

/** One real price check on a live key (about Rp 5). */
export async function checkShippingAction() {
  return wrapServerAction(() =>
    apiData(`${PATH}/check`, { method: "POST" }, shippingSettingsSchema)
  );
}

export async function tryCourierAction(form: TryCourierForm) {
  return wrapServerAction(() =>
    apiData(`${PATH}/try`, { method: "POST", body: JSON.stringify(form) }, tryCourierResultSchema)
  );
}

/** Tells Omza which Biteship plan the shop is on, so it can warn before the quota runs out. */
export async function updateBiteshipPlanAction(form: BiteshipPlanForm) {
  return write("PATCH", form);
}

/** "Periksa lagi" for the order quota: clears the mark, so the next refused booking sets it anew. */
export async function checkQuotaAction() {
  return wrapServerAction(() =>
    apiData(`${PATH}/quota-check`, { method: "POST" }, shippingSettingsSchema)
  );
}

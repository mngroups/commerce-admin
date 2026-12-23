"use server";

import { wrapServerAction } from "@mono/auth";
import { z } from "zod";

import { apiData } from "@/lib/api";

import { refundConsentViewSchema } from "../schema";

const PATH = "/v1/shop/refund-consent";

export async function getRefundConsentAction() {
  return apiData(PATH, { method: "GET" }, refundConsentViewSchema);
}

/** 409 for a stale version or one that already stands. */
export async function acceptRefundConsentAction(version: string) {
  return wrapServerAction(() =>
    apiData(PATH, { method: "POST", body: JSON.stringify({ version }) }, refundConsentViewSchema)
  );
}

/** 204; 409 when there is no standing consent. */
export async function withdrawRefundConsentAction() {
  return wrapServerAction(() => apiData(PATH, { method: "DELETE" }, z.null()));
}

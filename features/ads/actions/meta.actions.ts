"use server";

import { ApiError, wrapServerAction } from "@mono/auth";

import { apiData } from "@/lib/api";

import {
  type MetaStatus,
  metaAccountsSchema,
  metaCompleteSchema,
  metaConnectSchema,
  metaStatusSchema,
} from "../meta-schema";

const PATH = "/v1/ads/meta";

/** 503 means the API cannot keep keys (no box): the card is hidden, like an unavailable shop. */
export async function getMetaStatusAction(): Promise<MetaStatus | null> {
  try {
    return await apiData(PATH, { method: "GET" }, metaStatusSchema);
  } catch (error) {
    if (error instanceof ApiError && error.status === 503) return null;
    throw error;
  }
}

export async function getMetaAccountsAction() {
  return apiData(`${PATH}/accounts`, { method: "GET" }, metaAccountsSchema);
}

/** The answer is `{ url }`; the client sends the browser there. */
export async function connectMetaAction() {
  return wrapServerAction(() => apiData(`${PATH}/connect`, { method: "POST" }, metaConnectSchema));
}

/** Trades the one-time `code` and `state` Meta sent back for the connection. */
export async function completeMetaAction(input: { code: string; state: string }) {
  return wrapServerAction(() =>
    apiData(
      `${PATH}/complete`,
      { method: "POST", body: JSON.stringify({ code: input.code, state: input.state }) },
      metaCompleteSchema
    )
  );
}

export async function pickMetaAccountAction(adAccountId: string) {
  return wrapServerAction(() =>
    apiData(
      `${PATH}/account`,
      { method: "PUT", body: JSON.stringify({ ad_account_id: adAccountId }) },
      metaStatusSchema
    )
  );
}

export async function disconnectMetaAction() {
  return wrapServerAction(() => apiData(PATH, { method: "DELETE" }, metaStatusSchema));
}

"use server";

import { wrapServerAction } from "@mono/auth";

import { type Addon, addonSchema } from "@/features/addons/schema";
import { apiData } from "@/lib/api";
import { mediaUrl } from "@/lib/env";

import {
  type AddonBody,
  addonListSchema,
  type OperatorPurchase,
  operatorPurchaseSchema,
  type Queue,
  type QueueParams,
  queueSchema,
} from "../schema";

const PURCHASES = "/v1/platform/addon-purchases";
const ADDONS = "/v1/platform/addons";
const enc = encodeURIComponent;

async function fetchPurchase(path: string, init: RequestInit): Promise<OperatorPurchase> {
  const p = await apiData(path, init, operatorPurchaseSchema);
  return { ...p, attachment_urls: (p.answers.attachments ?? []).map(mediaUrl) };
}

export async function listQueueAction(params: QueueParams): Promise<Queue> {
  return apiData(PURCHASES, { method: "GET", params }, queueSchema);
}

export async function getOperatorPurchaseAction(id: string): Promise<OperatorPurchase> {
  return fetchPurchase(`${PURCHASES}/${enc(id)}`, { method: "GET" });
}

export async function startPurchaseAction(id: string) {
  return wrapServerAction(() => fetchPurchase(`${PURCHASES}/${enc(id)}/start`, { method: "POST" }));
}

export async function finishPurchaseAction(id: string) {
  return wrapServerAction(() => fetchPurchase(`${PURCHASES}/${enc(id)}/done`, { method: "POST" }));
}

export async function cancelOperatorPurchaseAction(id: string, reason: string) {
  return wrapServerAction(() =>
    fetchPurchase(`${PURCHASES}/${enc(id)}/cancel`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    })
  );
}

export async function saveNoteAction(id: string, note: string | null) {
  return wrapServerAction(() =>
    fetchPurchase(`${PURCHASES}/${enc(id)}/note`, {
      method: "PUT",
      body: JSON.stringify({ note }),
    })
  );
}

export async function listCatalogAction(): Promise<Addon[]> {
  return (await apiData(ADDONS, { method: "GET" }, addonListSchema)).items;
}

export async function createAddonAction(body: AddonBody) {
  return wrapServerAction(() =>
    apiData(ADDONS, { method: "POST", body: JSON.stringify(body) }, addonSchema)
  );
}

export async function updateAddonAction(id: string, body: AddonBody) {
  return wrapServerAction(() =>
    apiData(`${ADDONS}/${enc(id)}`, { method: "PATCH", body: JSON.stringify(body) }, addonSchema)
  );
}

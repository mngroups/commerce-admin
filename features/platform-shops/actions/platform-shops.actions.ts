"use server";

import { ApiError, wrapServerAction } from "@mono/auth";

import { type ShopLocation, shopLocationSchema } from "@/features/shop/location-schema";
import { apiData } from "@/lib/api";

import {
  type CreateShopBody,
  type PlatformShop,
  type PlatformShopList,
  type PlatformShopListParams,
  platformShopListSchema,
  platformShopSchema,
} from "../schema";
import {
  type ChangeSubscriptionBody,
  type Plan,
  planListSchema,
  type StartSubscriptionBody,
  type Subscription,
  subscriptionSchema,
} from "../subscription-schema";

const SHOPS = "/v1/platform/shops";

export async function listPlatformShopsAction(
  params: PlatformShopListParams
): Promise<PlatformShopList> {
  return apiData(SHOPS, { method: "GET", params }, platformShopListSchema);
}

export async function createPlatformShopAction(body: CreateShopBody) {
  return wrapServerAction(() =>
    apiData(SHOPS, { method: "POST", body: JSON.stringify(body) }, platformShopSchema)
  );
}

const shopPath = (id: string) => `${SHOPS}/${encodeURIComponent(id)}`;

/** One shop for its operator page; null when the id is unknown (404), so the page can say so. */
export async function getPlatformShopAction(id: string): Promise<PlatformShop | null> {
  try {
    return await apiData(shopPath(id), { method: "GET" }, platformShopSchema);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

/** The shop's current subscription; null when it has none. */
export async function getSubscriptionAction(id: string): Promise<Subscription | null> {
  return apiData(`${shopPath(id)}/subscription`, { method: "GET" }, subscriptionSchema.nullable());
}

export async function listPlansAction(): Promise<Plan[]> {
  return (await apiData("/v1/platform/plans", { method: "GET" }, planListSchema)).items;
}

/** Puts the shop on a plan: cancels the current subscription and starts a new period. */
export async function startSubscriptionAction(id: string, body: StartSubscriptionBody) {
  return wrapServerAction(() =>
    apiData(
      `${shopPath(id)}/subscription`,
      { method: "POST", body: JSON.stringify(body) },
      subscriptionSchema
    )
  );
}

/** Activates or cancels, or sets the fee override (`null` = follow the plan; the key is sent). */
export async function changeSubscriptionAction(id: string, body: ChangeSubscriptionBody) {
  return wrapServerAction(() =>
    apiData(
      `${shopPath(id)}/subscription`,
      { method: "PATCH", body: JSON.stringify(body) },
      subscriptionSchema
    )
  );
}

/** Mode uji on or off; answers the whole shop. */
export async function setPlatformSandboxAction(id: string, sandbox: boolean) {
  return wrapServerAction(() =>
    apiData(
      `${shopPath(id)}/sandbox`,
      { method: "PUT", body: JSON.stringify({ sandbox }) },
      platformShopSchema
    )
  );
}

/** Any shop's location, for the operator's form. */
export async function getPlatformLocationAction(id: string): Promise<ShopLocation> {
  return apiData(`${shopPath(id)}/location`, { method: "GET" }, shopLocationSchema);
}

/** A full replace: a null field clears it. */
export async function setPlatformLocationAction(id: string, body: ShopLocation) {
  return wrapServerAction(() =>
    apiData(
      `${shopPath(id)}/location`,
      { method: "PUT", body: JSON.stringify(body) },
      shopLocationSchema
    )
  );
}

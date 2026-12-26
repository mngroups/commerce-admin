"use server";

import { ApiError, wrapServerAction } from "@mono/auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { type ShopLocation, shopLocationSchema } from "@/features/shop/location-schema";
import { apiData } from "@/lib/api";
import {
  type Protection,
  type ProtectionBody,
  protectionSchema,
  type ShopRefundList,
  type ShopRefundParams,
  shopRefundListSchema,
} from "../protection-schema";
import {
  type CreateShopBody,
  createdShopSchema,
  deletedShopSchema,
  type PlatformShop,
  type PlatformShopList,
  type PlatformShopListParams,
  platformShopDetailSchema,
  platformShopListSchema,
  platformShopSchema,
} from "../schema";
import {
  type ChangeSubscriptionBody,
  type OpenShopBody,
  type Plan,
  planListSchema,
  type SetupInvoiceBody,
  type StartSubscriptionBody,
  type Subscription,
  setupInvoiceResultSchema,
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
    apiData(SHOPS, { method: "POST", body: JSON.stringify(body) }, createdShopSchema)
  );
}

const shopPath = (id: string) => `${SHOPS}/${encodeURIComponent(id)}`;

/** One shop for its operator page; null when the id is unknown (404), so the page can say so. */
export async function getPlatformShopAction(id: string): Promise<PlatformShop | null> {
  try {
    return await apiData(shopPath(id), { method: "GET" }, platformShopDetailSchema);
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

/** Drafts the setup invoice (two when split), to be issued from "Tagihan toko". */
export async function createSetupInvoiceAction(id: string, body: SetupInvoiceBody) {
  return wrapServerAction(() =>
    apiData(
      `${shopPath(id)}/setup-invoice`,
      { method: "POST", body: JSON.stringify(body) },
      setupInvoiceResultSchema
    )
  );
}

/** Ends the preparation: the trial month starts now. */
export async function openShopAction(id: string, body: OpenShopBody) {
  return wrapServerAction(() =>
    apiData(
      `${shopPath(id)}/open`,
      { method: "POST", body: JSON.stringify(body) },
      subscriptionSchema
    )
  );
}

/** Closes the shop, or opens it again; answers the whole shop. */
export async function setPlatformShopStatusAction(id: string, status: "active" | "suspended") {
  return wrapServerAction(() =>
    apiData(
      `${shopPath(id)}/status`,
      { method: "PUT", body: JSON.stringify({ status }) },
      platformShopDetailSchema
    )
  );
}

/** Deletes a shop for good; `confirmSlug` is what the operator typed. */
export async function deletePlatformShopAction(id: string, confirmSlug: string) {
  return wrapServerAction(async () => {
    const deleted = await apiData(
      shopPath(id),
      { method: "DELETE", body: JSON.stringify({ confirm_slug: confirmSlug }) },
      deletedShopSchema
    );
    // The top bar's shop list comes from the layout: it must not offer the deleted shop.
    revalidatePath("/", "layout");
    return deleted;
  });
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

/** The shop's buyer protection: masa awal, deliveries, refunds, freeze and its history. */
export async function getProtectionAction(id: string): Promise<Protection> {
  return apiData(`${shopPath(id)}/protection`, { method: "GET" }, protectionSchema);
}

/** Graduate, return to masa awal, freeze or unfreeze; the note is required. */
export async function setProtectionAction(id: string, body: ProtectionBody) {
  return wrapServerAction(() =>
    apiData(
      `${shopPath(id)}/protection`,
      { method: "POST", body: JSON.stringify(body) },
      protectionSchema
    )
  );
}

export async function listShopRefundsAction(
  id: string,
  params: ShopRefundParams
): Promise<ShopRefundList> {
  return apiData(`${shopPath(id)}/refunds`, { method: "GET", params }, shopRefundListSchema);
}

const refundPath = (id: string) => `/v1/platform/refunds/${encodeURIComponent(id)}`;

/** Sends a failed or manual refund again; 409 when its gateway has no refund method. */
export async function retryRefundAction(id: string) {
  return wrapServerAction(() => apiData(`${refundPath(id)}/retry`, { method: "POST" }, z.null()));
}

/** The seller refunded the buyer outside Omza. */
export async function settleRefundAction(id: string, note: string) {
  return wrapServerAction(() =>
    apiData(
      `${refundPath(id)}/settle`,
      { method: "POST", body: JSON.stringify({ note }) },
      z.null()
    )
  );
}

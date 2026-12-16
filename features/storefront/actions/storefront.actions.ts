"use server";

import { wrapServerAction } from "@mono/auth";
import { configMediaKeys, type StorefrontConfig } from "@mono/commerce";

import { apiData } from "@/lib/api";
import { mediaUrl, storeUrls } from "@/lib/env";

import { shopSettingsSchema } from "../../shop/schema";
import {
  previewTokenSchema,
  type SellerView,
  type StorefrontPageData,
  sellerViewSchema,
} from "../schema";

const CONFIG = "/v1/storefront/config";

export async function getStorefrontAction(): Promise<StorefrontPageData> {
  const [view, settings] = await Promise.all([
    apiData(CONFIG, { method: "GET" }, sellerViewSchema),
    apiData("/v1/shop/settings", { method: "GET" }, shopSettingsSchema),
  ]);
  // The published look's media too: the editor can go back to it.
  const keys = [view.draft, view.published].flatMap((c) => (c ? configMediaKeys(c) : []));
  const media = Object.fromEntries(keys.map((k) => [k, mediaUrl(k)]));
  return {
    view,
    media,
    store: storeUrls(settings, view.custom_domain_allowed),
    custom_domain: settings.domain,
  };
}

export async function saveDraftAction(config: StorefrontConfig) {
  return wrapServerAction(
    (): Promise<SellerView> =>
      apiData(CONFIG, { method: "PUT", body: JSON.stringify(config) }, sellerViewSchema)
  );
}

export async function publishAction() {
  return wrapServerAction(
    (): Promise<SellerView> => apiData(`${CONFIG}/publish`, { method: "POST" }, sellerViewSchema)
  );
}

export async function previewTokenAction() {
  return wrapServerAction(() =>
    apiData("/v1/storefront/preview-token", { method: "POST" }, previewTokenSchema)
  );
}

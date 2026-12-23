import "server-only";

import { isRedirectError } from "@mono/auth";
import { z } from "zod";

import type { Org } from "@/features/auth/schema";
import type { MyShop } from "@/features/shop-switch/schema";

import { apiData } from "./api";
import { getAuthPortalUrl, getCompanyLogoUrl } from "./app-config";
import { isSingleShop } from "./env";

const TIMEOUT_MS = 2_000;

/** GET /v1/shop/brand: open to every member, unlike the plan itself. */
export const shopBrandSchema = z.object({ custom_logo: z.boolean() });

async function mayUseOwnLogo(): Promise<boolean> {
  try {
    const options = { method: "GET", timeoutMs: TIMEOUT_MS };
    return (await apiData("/v1/shop/brand", options, shopBrandSchema)).custom_logo;
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return false;
  }
}

/**
 * The logo at the top of the panel; null shows Omza's. The active shop's own logo needs a plan
 * with `custom_logo` (asked for that shop). It is the shop's logo from Tampilan toko; a shop
 * that is its own organization (one org, one shop) without one keeps the organization's logo
 * from monexa-auth. A jual-putus deployment has no plans and shows the client company's.
 */
export async function getPanelLogoUrl(
  org: Org | null,
  shop: MyShop | null
): Promise<string | null> {
  if (isSingleShop()) return getCompanyLogoUrl();
  if (!shop || !(await mayUseOwnLogo())) return null;
  if (shop.logo_url) return shop.logo_url;
  const portal = getAuthPortalUrl();
  // In an org with many shops the org's logo is the partner's, not this shop's.
  if (!portal || shop.id !== org?.id) return null;
  return `${portal}/branding/org-logos/${encodeURIComponent(org.id)}`;
}

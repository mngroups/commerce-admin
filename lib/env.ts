import "server-only";

/** Server-only. A jual-putus deployment: one shop, no SaaS screens (domain, shop list). */
export function isSingleShop(): boolean {
  return process.env.SINGLE_SHOP === "true";
}

/**
 * Server-only. Where the shop's Omza storefront lives. The preview always uses the platform host
 * (`<slug><STOREFRONT_HOST_SUFFIX>`), since a custom domain may not point at the storefront yet;
 * "Lihat toko" uses the custom domain when there is one and the plan allows custom domains (a
 * stored domain on a downgraded plan isn't served). Null when the suffix isn't configured.
 */
export function storeUrls(
  shop: { slug: string; domain: string | null },
  customDomainAllowed: boolean
): { preview_origin: string; public_url: string } | null {
  const suffix = process.env.STOREFRONT_HOST_SUFFIX ?? "";
  if (!suffix.startsWith(".")) return null;
  const platform = `https://${shop.slug}${suffix}`;
  return {
    preview_origin: platform,
    public_url: shop.domain && customDomainAllowed ? `https://${shop.domain}` : platform,
  };
}

/** Server-only. Public URL of a product media key (the same `MEDIA_BASE_URL` as the API's). */
export function mediaUrl(key: string): string {
  const base = (process.env.MEDIA_BASE_URL ?? "").replace(/\/+$/, "");
  return `${base}/${key}`;
}

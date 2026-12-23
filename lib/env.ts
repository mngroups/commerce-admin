import "server-only";

import { normalizeSupportNumber, type SupportConfig } from "@/features/support/message";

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

/**
 * Server-only. Where the "Bantuan" button sends reports: `SUPPORT_WHATSAPP` (international
 * digits, 62…) and the optional `SUPPORT_HOURS` line. Null hides the button; a malformed number
 * is treated as unset, with a warning, rather than opening a broken link.
 */
export function getSupportConfig(): SupportConfig | null {
  const raw = process.env.SUPPORT_WHATSAPP?.trim();
  if (!raw) return null;
  const whatsapp = normalizeSupportNumber(raw);
  if (!whatsapp) {
    console.warn("SUPPORT_WHATSAPP is not a 62… number; the Bantuan button is hidden");
    return null;
  }
  return { whatsapp, hours: process.env.SUPPORT_HOURS?.trim() || null };
}

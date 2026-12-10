import "server-only";

/** Server-only. A jual-putus deployment: one shop, no SaaS screens (domain, shop list). */
export function isSingleShop(): boolean {
  return process.env.SINGLE_SHOP === "true";
}

/** Server-only. Public URL of a product media key (the same `MEDIA_BASE_URL` as the API's). */
export function mediaUrl(key: string): string {
  const base = (process.env.MEDIA_BASE_URL ?? "").replace(/\/+$/, "");
  return `${base}/${key}`;
}

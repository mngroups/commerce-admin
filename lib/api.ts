import "server-only";

import { ApiError, apiEnvelope } from "@mono/auth";
import { cookies } from "next/headers";
import type { z } from "zod";

import { COOKIES } from "@/lib/app-config";
import { apiClient } from "@/lib/session";

type RequestOptions = Parameters<typeof apiClient>[1];

/** The header that names the shop a seller call acts on. */
export const SHOP_HEADER = "x-omza-shop";

/** Calls that are not about one shop: the shop list itself and the MN operator routes. */
function isShopScoped(path: string): boolean {
  const route = path.split("?")[0];
  return route !== "/v1/shop/mine" && !route.startsWith("/v1/platform/");
}

/**
 * `{ "x-omza-shop": <active shop> }` for a seller call while a shop is chosen, else `{}`.
 * Without the header the BE uses the member's only shop (or asks to pick one).
 */
export async function shopHeaders(path: string): Promise<Record<string, string>> {
  if (!isShopScoped(path)) return {};
  const shopId = (await cookies()).get(COOKIES.activeShop)?.value;
  return shopId ? { [SHOP_HEADER]: shopId } : {};
}

/**
 * Calls the API and returns the envelope's `data`, validated by `dataSchema`. A non-success
 * envelope throws `ApiError` with the API's Indonesian message and status. Server Actions call
 * it directly for reads and inside `wrapServerAction` for mutations, so the message survives
 * Next's production redaction and reaches the toast as-is. Seller calls carry the active shop.
 */
export async function apiData<T extends z.ZodTypeAny>(
  path: string,
  options: RequestOptions,
  dataSchema: T
): Promise<z.infer<T>> {
  const shop = await shopHeaders(path);
  const init: RequestOptions = Object.keys(shop).length
    ? // apiClient spreads `headers`, so they must be a plain object (not a `Headers`).
      { ...options, headers: { ...Object.fromEntries(new Headers(options.headers)), ...shop } }
    : options;
  const res = await apiClient(path, init, apiEnvelope(dataSchema));
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  // The envelope's generic `data: T` doesn't survive zod's object output type for an open T.
  return (res as { data: z.infer<T> }).data;
}

import "server-only";

import { cookies } from "next/headers";

import { apiData } from "@/lib/api";
import { COOKIES } from "@/lib/app-config";

import { type ActiveShop, type MyShops, myShopsSchema } from "./schema";

/** GET /v1/shop/mine. Sent without `X-Omza-Shop` (see `apiData`). */
export async function listMyShops(): Promise<MyShops> {
  return apiData("/v1/shop/mine", { method: "GET" }, myShopsSchema);
}

/**
 * The shop being managed. The cookie is only a choice: a shop it names that is not in
 * `/v1/shop/mine` (access revoked, another org, made up) is dropped. Without a valid choice the
 * member's only shop is used; with several, `shop` is null and the layout asks to pick one.
 */
export async function getActiveShop(): Promise<ActiveShop> {
  const [{ items, org_wide }, store] = await Promise.all([listMyShops(), cookies()]);
  const chosen = store.get(COOKIES.activeShop)?.value;
  const shop = items.find((item) => item.id === chosen) ?? (items.length === 1 ? items[0] : null);
  return { shop, shops: items, orgWide: org_wide };
}

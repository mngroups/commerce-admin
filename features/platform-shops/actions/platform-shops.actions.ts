"use server";

import { wrapServerAction } from "@mono/auth";

import { apiData } from "@/lib/api";

import {
  type CreateShopBody,
  type PlatformShopList,
  type PlatformShopListParams,
  platformShopListSchema,
  platformShopSchema,
} from "../schema";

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

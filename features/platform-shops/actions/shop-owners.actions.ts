"use server";

import { wrapServerAction } from "@mono/auth";

import { apiData } from "@/lib/api";

import {
  type AddOwnerBody,
  addedOwnerSchema,
  type Owner,
  ownerListSchema,
  removedOwnerSchema,
} from "../owner-schema";

const ownersPath = (shopId: string) => `/v1/platform/shops/${encodeURIComponent(shopId)}/owners`;

export async function listShopOwnersAction(shopId: string): Promise<{ items: Owner[] }> {
  return apiData(ownersPath(shopId), { method: "GET" }, ownerListSchema);
}

export async function addShopOwnerAction(shopId: string, body: AddOwnerBody) {
  return wrapServerAction(() =>
    apiData(ownersPath(shopId), { method: "POST", body: JSON.stringify(body) }, addedOwnerSchema)
  );
}

/** Takes the shop away from this person; their account stays. */
export async function removeShopOwnerAction(shopId: string, userId: string) {
  return wrapServerAction(() =>
    apiData(
      `${ownersPath(shopId)}/${encodeURIComponent(userId)}`,
      { method: "DELETE" },
      removedOwnerSchema
    )
  );
}

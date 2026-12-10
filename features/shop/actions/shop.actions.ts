"use server";

import { wrapServerAction } from "@mono/auth";

import { apiData } from "@/lib/api";

import {
  type Channel,
  channelListSchema,
  type ShopSettings,
  type ShopSettingsPatch,
  shopSettingsSchema,
} from "../schema";

const SETTINGS = "/v1/shop/settings";

export async function listChannelsAction(): Promise<Channel[]> {
  return (await apiData("/v1/shop/channels", { method: "GET" }, channelListSchema)).items;
}

export async function getShopSettingsAction(): Promise<ShopSettings> {
  return apiData(SETTINGS, { method: "GET" }, shopSettingsSchema);
}

export async function updateShopSettingsAction(patch: ShopSettingsPatch) {
  return wrapServerAction(() =>
    apiData(SETTINGS, { method: "PATCH", body: JSON.stringify(patch) }, shopSettingsSchema)
  );
}

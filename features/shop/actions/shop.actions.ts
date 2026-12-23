"use server";

import { wrapServerAction } from "@mono/auth";
import {
  type ShopInfo,
  type ShopInfoResponse,
  shopInfoResponseSchema,
} from "@/features/geo/schema";
import { apiData } from "@/lib/api";

import {
  type Channel,
  channelListSchema,
  type ShopMarketing,
  type ShopMarketingPatch,
  type ShopSettings,
  type ShopSettingsPatch,
  shopMarketingSchema,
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

const MARKETING = "/v1/shop/marketing";

export async function getShopMarketingAction(): Promise<ShopMarketing> {
  return apiData(MARKETING, { method: "GET" }, shopMarketingSchema);
}

export async function updateShopMarketingAction(patch: ShopMarketingPatch) {
  return wrapServerAction(() =>
    apiData(MARKETING, { method: "PATCH", body: JSON.stringify(patch) }, shopMarketingSchema)
  );
}

const INFO = "/v1/shop/info";

export async function getShopInfoAction(): Promise<ShopInfoResponse> {
  return apiData(INFO, { method: "GET" }, shopInfoResponseSchema);
}

export async function updateShopInfoAction(info: ShopInfo) {
  return wrapServerAction(() =>
    apiData(INFO, { method: "PUT", body: JSON.stringify(info) }, shopInfoResponseSchema)
  );
}

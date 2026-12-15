"use server";

import { apiData } from "@/lib/api";

import { type ShopLocation, shopLocationSchema } from "../location-schema";

export async function getShopLocationAction(): Promise<ShopLocation> {
  return apiData("/v1/shop/location", { method: "GET" }, shopLocationSchema);
}

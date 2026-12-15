"use server";

import { apiData } from "@/lib/api";

import { type ShopPlan, shopPlanSchema } from "../schema";

export async function getShopPlanAction(): Promise<ShopPlan> {
  return apiData("/v1/shop/plan", { method: "GET" }, shopPlanSchema);
}

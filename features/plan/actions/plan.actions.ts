"use server";

import { apiData } from "@/lib/api";

import { type ShopPlan, type StaffUsage, shopPlanSchema, staffUsageSchema } from "../schema";

export async function getShopPlanAction(): Promise<ShopPlan> {
  return apiData("/v1/shop/plan", { method: "GET" }, shopPlanSchema);
}

export async function getStaffUsageAction(): Promise<StaffUsage> {
  return apiData("/v1/shop/plan/staff", { method: "GET" }, staffUsageSchema);
}

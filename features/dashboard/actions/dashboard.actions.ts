"use server";

import { apiData } from "@/lib/api";

import { type Dashboard, dashboardSchema } from "../schema";

export async function getDashboardAction(): Promise<Dashboard> {
  return apiData("/v1/dashboard", { method: "GET" }, dashboardSchema);
}

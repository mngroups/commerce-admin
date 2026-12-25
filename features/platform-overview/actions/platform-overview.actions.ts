"use server";

import { apiData } from "@/lib/api";

import { type PlatformOverview, platformOverviewSchema } from "../schema";

export async function getPlatformOverviewAction(): Promise<PlatformOverview> {
  return apiData("/v1/platform/overview", { method: "GET" }, platformOverviewSchema);
}

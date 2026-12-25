"use server";

import { apiData } from "@/lib/api";

import { type PlatformOrg, platformOrgListSchema } from "../schema";

export async function listPlatformOrgsAction(): Promise<{ items: PlatformOrg[] }> {
  return apiData("/v1/platform/orgs", { method: "GET" }, platformOrgListSchema);
}

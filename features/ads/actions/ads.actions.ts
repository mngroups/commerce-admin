"use server";

import type { AnalyticsRange } from "@/features/analytics/schema";

import { parseRange } from "@/features/analytics/schema";
import { apiData } from "@/lib/api";
import { type AdsReport, adsReportSchema } from "../schema";

export async function getAdsReportAction(range: AnalyticsRange): Promise<AdsReport> {
  // A Server Action takes any value from the client: only the API's ranges go through.
  const safe = parseRange(String(range)) ?? 30;
  return apiData(`/v1/analytics/ads?range=${safe}`, { method: "GET" }, adsReportSchema);
}

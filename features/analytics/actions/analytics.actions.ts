"use server";

import { apiData } from "@/lib/api";

import { type Analytics, type AnalyticsRange, analyticsSchema, parseRange } from "../schema";

export async function getAnalyticsAction(range: AnalyticsRange): Promise<Analytics> {
  // A Server Action takes any value from the client: only the API's ranges go through.
  const safe = parseRange(String(range)) ?? 30;
  return apiData(`/v1/analytics?range=${safe}`, { method: "GET" }, analyticsSchema);
}

"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type { AnalyticsRange } from "@/features/analytics/schema";
import { shopKey, useShopId } from "@/features/shop/shop-context";

import { getAdsReportAction } from "../actions/ads.actions";

export const ADS_REPORT_KEY = "ads-report";

/**
 * Sales per campaign and ad over `range` days. `enabled` is false without `shop.order:view`
 * or on a plan without `ads_report` (the API answers 403).
 */
export function useAdsReport(range: AnalyticsRange, enabled: boolean) {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, ADS_REPORT_KEY, range),
    queryFn: () => getAdsReportAction(range),
    staleTime: 60_000,
    placeholderData: keepPreviousData,
    enabled,
  });
}

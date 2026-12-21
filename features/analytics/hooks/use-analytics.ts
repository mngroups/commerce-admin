"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { shopKey, useShopId } from "@/features/shop/shop-context";

import { getAnalyticsAction } from "../actions/analytics.actions";
import type { AnalyticsRange } from "../schema";

export const ANALYTICS_KEY = "analytics";

/**
 * The shop's visits and sales over `range` days. `enabled` is false without `shop.order:view`
 * (the API answers 403). The last range stays on screen while the next one loads.
 */
export function useAnalytics(range: AnalyticsRange, enabled: boolean) {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, ANALYTICS_KEY, range),
    queryFn: () => getAnalyticsAction(range),
    staleTime: 60_000,
    placeholderData: keepPreviousData,
    enabled,
  });
}

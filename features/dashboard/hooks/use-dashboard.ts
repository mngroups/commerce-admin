"use client";

import { useQuery } from "@tanstack/react-query";

import { shopKey, useShopId } from "@/features/shop/shop-context";

import { getDashboardAction } from "../actions/dashboard.actions";

/** Today's numbers for the active shop. `enabled` is false without `shop.order:view` (the API answers 403). */
export function useDashboard(enabled: boolean) {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, "dashboard"),
    queryFn: () => getDashboardAction(),
    staleTime: 30_000,
    enabled,
  });
}

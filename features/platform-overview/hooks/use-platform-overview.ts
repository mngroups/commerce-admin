"use client";

import { useQuery } from "@tanstack/react-query";

import { shopKey, useShopId } from "@/features/shop/shop-context";

import { getPlatformOverviewAction } from "../actions/platform-overview.actions";

export function usePlatformOverview() {
  // On operator screens the key is the org (its permission), not a shop.
  const orgId = useShopId();
  return useQuery({
    queryKey: shopKey(orgId, "platform-overview"),
    queryFn: () => getPlatformOverviewAction(),
    staleTime: 30_000,
  });
}

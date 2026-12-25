"use client";

import { useQuery } from "@tanstack/react-query";

import { shopKey, useShopId } from "@/features/shop/shop-context";

import { listPlatformOrgsAction } from "../actions/platform-orgs.actions";

export const PLATFORM_ORGS_KEY = "platform-orgs";

/** The organizations for the create-shop form; `enabled` keeps it unread until the form opens. */
export function usePlatformOrgs(enabled: boolean) {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, PLATFORM_ORGS_KEY),
    queryFn: () => listPlatformOrgsAction(),
    staleTime: 30_000,
    enabled,
  });
}

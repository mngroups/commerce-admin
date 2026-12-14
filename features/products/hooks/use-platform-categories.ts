"use client";

import { useQuery } from "@tanstack/react-query";

import { shopKey, useShopId } from "@/features/shop/shop-context";

import { listPlatformCategoriesAction } from "../actions/platform-categories.actions";

/** The mall taxonomy is the platform's, not the shop's, and does not change while the app runs. */
export function usePlatformCategories(enabled = true) {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, "platform-categories"),
    queryFn: () => listPlatformCategoriesAction(),
    staleTime: Number.POSITIVE_INFINITY,
    enabled,
  });
}

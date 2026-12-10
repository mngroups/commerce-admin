"use client";

import { useQuery } from "@tanstack/react-query";

import { listChannelsAction } from "../actions/shop.actions";
import { shopKey, useShopId } from "../shop-context";

/** The shop's sales channels (own store, mall, marketplaces), for badges and filters. */
export function useChannels() {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, "channels"),
    queryFn: () => listChannelsAction(),
    staleTime: 30_000,
  });
}

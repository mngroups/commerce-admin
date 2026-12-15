"use client";

import { useQuery } from "@tanstack/react-query";

import { getShopLocationAction } from "../actions/location.actions";
import { shopKey, useShopId } from "../shop-context";

export function useShopLocation() {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, "shop-location"),
    queryFn: () => getShopLocationAction(),
  });
}

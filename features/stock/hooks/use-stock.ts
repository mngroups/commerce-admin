"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { shopKey, useShopId } from "@/features/shop/shop-context";

import { listStockLevelsAction } from "../actions/stock.actions";
import type { StockLevelParams } from "../schema";

export function useStockLevels(params: StockLevelParams) {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, "stock", "levels", params),
    queryFn: () => listStockLevelsAction(params),
    staleTime: 0,
    placeholderData: keepPreviousData,
  });
}

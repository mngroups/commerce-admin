"use client";

import { unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { ShopInfo } from "@/features/geo/schema";
import { toast } from "@/lib/toast";

import { getShopInfoAction, updateShopInfoAction } from "../actions/shop.actions";
import { shopKey, useShopId } from "../shop-context";

export const SHOP_INFO_KEY = "shop-info";

export function useShopInfo() {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, SHOP_INFO_KEY),
    queryFn: () => getShopInfoAction(),
    staleTime: 30_000,
  });
}

/** Saves the whole store info; the API answers with the stored info, which becomes the cache. */
export function useUpdateShopInfo() {
  const shopId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (info: ShopInfo) => unwrapServerAction(await updateShopInfoAction(info)),
    onSuccess: (res) => qc.setQueryData(shopKey(shopId, SHOP_INFO_KEY), res),
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

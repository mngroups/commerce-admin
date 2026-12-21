"use client";

import { unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { toast } from "@/lib/toast";

import { getShopMarketingAction, updateShopMarketingAction } from "../actions/shop.actions";
import type { ShopMarketingPatch } from "../schema";
import { shopKey, useShopId } from "../shop-context";

export const MARKETING_KEY = "marketing";

export function useShopMarketing() {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, MARKETING_KEY),
    queryFn: () => getShopMarketingAction(),
    staleTime: 30_000,
  });
}

/** Saves the changed ids; the API answers with all four, which become the cache. */
export function useUpdateShopMarketing() {
  const shopId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: ShopMarketingPatch) =>
      unwrapServerAction(await updateShopMarketingAction(patch)),
    onSuccess: (marketing) => qc.setQueryData(shopKey(shopId, MARKETING_KEY), marketing),
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

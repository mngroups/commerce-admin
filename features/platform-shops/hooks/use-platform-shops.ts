"use client";

import { unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { shopKey, useShopId } from "@/features/shop/shop-context";
import { toast } from "@/lib/toast";

import {
  createPlatformShopAction,
  listPlatformShopsAction,
} from "../actions/platform-shops.actions";
import type { CreateShopBody, PlatformShopListParams } from "../schema";

/** Keyed under the active org too: the permission to see this list belongs to it. */
export const PLATFORM_SHOPS_KEY = "platform-shops";

export function usePlatformShops(params: PlatformShopListParams) {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, PLATFORM_SHOPS_KEY, params),
    queryFn: () => listPlatformShopsAction(params),
    staleTime: 0,
    placeholderData: (prev) => prev,
  });
}

export function useCreatePlatformShop() {
  const shopId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateShopBody) =>
      unwrapServerAction(await createPlatformShopAction(body)),
    onSuccess: () => qc.invalidateQueries({ queryKey: shopKey(shopId, PLATFORM_SHOPS_KEY) }),
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

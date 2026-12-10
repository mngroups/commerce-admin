"use client";

import { unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { toast } from "@/lib/toast";

import { getShopSettingsAction, updateShopSettingsAction } from "../actions/shop.actions";
import type { ShopSettingsPatch } from "../schema";
import { shopKey, useShopId } from "../shop-context";

export const SETTINGS_KEY = "settings";

export function useShopSettings() {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, SETTINGS_KEY),
    queryFn: () => getShopSettingsAction(),
    staleTime: 30_000,
  });
}

/** Saves one section; the API answers with the whole settings, which become the cache. */
export function useUpdateShopSettings() {
  const shopId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: ShopSettingsPatch) =>
      unwrapServerAction(await updateShopSettingsAction(patch)),
    onSuccess: (settings) => qc.setQueryData(shopKey(shopId, SETTINGS_KEY), settings),
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

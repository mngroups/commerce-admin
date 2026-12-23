"use client";

import { unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { DEFAULT_TIMEZONE, type ShopTimezone } from "@/lib/timezone";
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

/** Mode uji: the shop takes sandbox keys only. False until the settings load. */
export function useShopSandbox(): boolean {
  return Boolean(useShopSettings().data?.is_sandbox);
}

/** Masa awal: the shop has not graduated yet. False until the settings load. */
export function useShopInTrial(): boolean {
  return Boolean(useShopSettings().data?.in_trial);
}

/** The open shop's zone: every time on its pages follows it. WITA until the settings load. */
export function useShopTimezone(): ShopTimezone {
  return useShopSettings().data?.timezone ?? DEFAULT_TIMEZONE;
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

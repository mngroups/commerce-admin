"use client";

import { unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { shopKey, useShopId } from "@/features/shop/shop-context";
import { toast } from "@/lib/toast";

import {
  checkThemeAction,
  getPlatformThemeAction,
  grantThemeAction,
  listPlatformThemesAction,
  listThemeShopsAction,
  revokeThemeAction,
  saveThemeAction,
} from "../actions/platform-themes.actions";
import type { PlatformThemeDetail, SaveThemeBody } from "../schema";

/** Keyed under the operator's active org: the permission to see themes belongs to it. */
export const PLATFORM_THEMES_KEY = "platform-themes";

export function usePlatformThemes() {
  const orgId = useShopId();
  return useQuery({
    queryKey: shopKey(orgId, PLATFORM_THEMES_KEY, "list"),
    queryFn: () => listPlatformThemesAction(),
    staleTime: 0,
  });
}

export function usePlatformTheme(id: string) {
  const orgId = useShopId();
  return useQuery({
    queryKey: shopKey(orgId, PLATFORM_THEMES_KEY, "detail", id),
    queryFn: () => getPlatformThemeAction(id),
    staleTime: 0,
  });
}

/** Every shop, to preview on or give access to. */
export function useThemeShops() {
  const orgId = useShopId();
  return useQuery({
    queryKey: shopKey(orgId, PLATFORM_THEMES_KEY, "shops"),
    queryFn: () => listThemeShopsAction(),
    staleTime: 30_000,
  });
}

export function useCheckTheme() {
  return useMutation({
    mutationFn: async (manifest: unknown) => unwrapServerAction(await checkThemeAction(manifest)),
  });
}

export function useSaveTheme() {
  const orgId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: SaveThemeBody) => unwrapServerAction(await saveThemeAction(body)),
    onSuccess: (saved) => {
      toast.success(`Tema tersimpan sebagai versi ${saved.version}`);
      return qc.invalidateQueries({ queryKey: shopKey(orgId, PLATFORM_THEMES_KEY) });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

/** Giving or taking access answers the theme's new detail, which replaces the cached one. */
function useAccessMutation(
  id: string,
  run: (shopId: string) => Promise<PlatformThemeDetail>,
  done: string
) {
  const orgId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: (detail) => {
      qc.setQueryData(shopKey(orgId, PLATFORM_THEMES_KEY, "detail", id), detail);
      toast.success(done);
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

export function useGrantTheme(id: string) {
  return useAccessMutation(
    id,
    async (shopId) => unwrapServerAction(await grantThemeAction(id, shopId)),
    "Akses tema diberikan"
  );
}

export function useRevokeTheme(id: string) {
  return useAccessMutation(
    id,
    async (shopId) => unwrapServerAction(await revokeThemeAction(id, shopId)),
    "Akses tema dicabut"
  );
}

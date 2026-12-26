"use client";

import { unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ShopLocation } from "@/features/shop/location-schema";
import { shopKey, useShopId } from "@/features/shop/shop-context";
import { toast } from "@/lib/toast";
import {
  changeSubscriptionAction,
  getPlatformLocationAction,
  getPlatformShopAction,
  getSubscriptionAction,
  listPlansAction,
  setPlatformLocationAction,
  setPlatformSandboxAction,
  startSubscriptionAction,
} from "../actions/platform-shops.actions";

import type { PlatformShop } from "../schema";
import type { ChangeSubscriptionBody, StartSubscriptionBody } from "../subscription-schema";
import { PLATFORM_SHOPS_KEY } from "./use-platform-shops";

/** Keys sit under the operator's active org (its permission) and name the shop they describe. */
export const platformShopKey = (orgId: string, id: string, ...rest: unknown[]) =>
  shopKey(orgId, PLATFORM_SHOPS_KEY, "detail", id, ...rest);

export function usePlatformShop(id: string) {
  const orgId = useShopId();
  return useQuery({
    queryKey: platformShopKey(orgId, id),
    queryFn: () => getPlatformShopAction(id),
  });
}

export function useSubscription(id: string) {
  const orgId = useShopId();
  return useQuery({
    queryKey: platformShopKey(orgId, id, "subscription"),
    queryFn: () => getSubscriptionAction(id),
    staleTime: 0,
  });
}

export function usePlans() {
  const orgId = useShopId();
  return useQuery({
    queryKey: shopKey(orgId, "platform-plans"),
    queryFn: () => listPlansAction(),
    staleTime: 60_000,
  });
}

function useSubscriptionMutation<B>(id: string, call: (body: B) => Promise<unknown>) {
  const orgId = useShopId();
  const qc = useQueryClient();
  const refresh = () =>
    qc.invalidateQueries({ queryKey: platformShopKey(orgId, id, "subscription") });
  return useMutation({
    mutationFn: (body: B) => call(body),
    onSuccess: refresh,
    onError: (error) => {
      toast.error(getErrorMessage(error));
      // A refusal usually means the subscription changed meanwhile: show what it is now.
      void refresh();
    },
  });
}

export function useStartSubscription(id: string) {
  return useSubscriptionMutation(id, async (body: StartSubscriptionBody) =>
    unwrapServerAction(await startSubscriptionAction(id, body))
  );
}

export function useChangeSubscription(id: string) {
  return useSubscriptionMutation(id, async (body: ChangeSubscriptionBody) =>
    unwrapServerAction(await changeSubscriptionAction(id, body))
  );
}

export function usePlatformLocation(id: string) {
  const orgId = useShopId();
  return useQuery({
    queryKey: platformShopKey(orgId, id, "location"),
    queryFn: () => getPlatformLocationAction(id),
  });
}

export function useSetPlatformLocation(id: string) {
  const orgId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: ShopLocation) =>
      unwrapServerAction(await setPlatformLocationAction(id, body)),
    onSuccess: (saved) => qc.setQueryData(platformShopKey(orgId, id, "location"), saved),
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

export function useSetPlatformSandbox(id: string) {
  const orgId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (sandbox: boolean) =>
      unwrapServerAction(await setPlatformSandboxAction(id, sandbox)),
    onSuccess: (shop) => {
      // This answer has no `has_transactions`: keep the one the detail read.
      qc.setQueryData<PlatformShop>(
        platformShopKey(orgId, id),
        (old) => old && { ...old, ...shop }
      );
      // The list shows a "Mode uji" label: stale, refetched when it is opened again.
      void qc.invalidateQueries({
        queryKey: shopKey(orgId, PLATFORM_SHOPS_KEY),
        refetchType: "none",
      });
      toast.success(shop.is_sandbox ? "Mode uji dinyalakan" : "Mode uji dimatikan");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

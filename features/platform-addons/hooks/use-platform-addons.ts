"use client";

import { unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { shopKey, useShopId } from "@/features/shop/shop-context";
import { toast } from "@/lib/toast";

import {
  cancelOperatorPurchaseAction,
  createAddonAction,
  finishPurchaseAction,
  getOperatorPurchaseAction,
  listCatalogAction,
  listQueueAction,
  saveNoteAction,
  startPurchaseAction,
  updateAddonAction,
} from "../actions/platform-addons.actions";
import type { AddonBody, QueueParams } from "../schema";

/** Keyed under the operator's active org: the permission to see add-ons belongs to it. */
export const PLATFORM_ADDONS_KEY = "platform-addons";

export function useQueue(params: QueueParams) {
  const orgId = useShopId();
  return useQuery({
    queryKey: shopKey(orgId, PLATFORM_ADDONS_KEY, "queue", params),
    queryFn: () => listQueueAction(params),
    placeholderData: (prev) => prev,
    staleTime: 0,
  });
}

export function useOperatorPurchase(id: string) {
  const orgId = useShopId();
  return useQuery({
    queryKey: shopKey(orgId, PLATFORM_ADDONS_KEY, "purchase", id),
    queryFn: () => getOperatorPurchaseAction(id),
    staleTime: 0,
  });
}

export function usePlatformCatalog() {
  const orgId = useShopId();
  return useQuery({
    queryKey: shopKey(orgId, PLATFORM_ADDONS_KEY, "catalog"),
    queryFn: () => listCatalogAction(),
    staleTime: 0,
  });
}

function useAddonMutation<A, R>(fn: (arg: A) => Promise<R>) {
  const orgId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => qc.invalidateQueries({ queryKey: shopKey(orgId, PLATFORM_ADDONS_KEY) }),
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

export const useStartPurchase = () =>
  useAddonMutation(async (id: string) => unwrapServerAction(await startPurchaseAction(id)));

export const useFinishPurchase = () =>
  useAddonMutation(async (id: string) => unwrapServerAction(await finishPurchaseAction(id)));

export const useCancelOperatorPurchase = () =>
  useAddonMutation(async ({ id, reason }: { id: string; reason: string }) =>
    unwrapServerAction(await cancelOperatorPurchaseAction(id, reason))
  );

export const useSaveNote = () =>
  useAddonMutation(async ({ id, note }: { id: string; note: string | null }) =>
    unwrapServerAction(await saveNoteAction(id, note))
  );

export const useSaveAddon = () =>
  useAddonMutation(async ({ id, body }: { id?: string; body: AddonBody }) =>
    unwrapServerAction(await (id ? updateAddonAction(id, body) : createAddonAction(body)))
  );

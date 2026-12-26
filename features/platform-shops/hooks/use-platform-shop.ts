"use client";

import { ApiError, unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { PLATFORM_INVOICES_KEY } from "@/features/platform-billing/hooks/use-platform-invoices";
import type { ShopLocation } from "@/features/shop/location-schema";
import { shopKey, useShopId } from "@/features/shop/shop-context";
import { toast } from "@/lib/toast";
import {
  changeSubscriptionAction,
  createSetupInvoiceAction,
  deletePlatformShopAction,
  getPlatformLocationAction,
  getPlatformShopAction,
  getSubscriptionAction,
  listPlansAction,
  openShopAction,
  setPlatformLocationAction,
  setPlatformSandboxAction,
  setPlatformShopStatusAction,
  startSubscriptionAction,
} from "../actions/platform-shops.actions";

import type { PlatformShop } from "../schema";
import type {
  ChangeSubscriptionBody,
  OpenShopBody,
  SetupInvoiceBody,
  StartSubscriptionBody,
  Subscription,
} from "../subscription-schema";
import { PLATFORM_SHOPS_KEY } from "./use-platform-shops";

/** A refusal that means the shop is not what the page shows: changed (409) or gone (404). */
const isOutdated = (error: unknown) =>
  error instanceof ApiError && (error.status === 404 || error.status === 409);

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

export const plansKey = (orgId: string) => shopKey(orgId, "platform-plans");

export function usePlans(enabled = true) {
  const orgId = useShopId();
  return useQuery({
    enabled,
    queryKey: plansKey(orgId),
    queryFn: () => listPlansAction(),
    staleTime: 60_000,
  });
}

function useSubscriptionMutation<B>(id: string, call: (body: B) => Promise<Subscription>) {
  const orgId = useShopId();
  const qc = useQueryClient();
  const refresh = () => {
    // A new subscription may reopen a shop closed as `ended`: its status is read again too.
    void qc.invalidateQueries({ queryKey: platformShopKey(orgId, id), exact: true });
    void qc.invalidateQueries({
      queryKey: shopKey(orgId, PLATFORM_SHOPS_KEY),
      refetchType: "none",
    });
    return qc.invalidateQueries({ queryKey: platformShopKey(orgId, id, "subscription") });
  };
  return useMutation({
    mutationFn: (body: B) => call(body),
    onSuccess: refresh,
    onError: (error) => {
      toast.error(getErrorMessage(error));
      // A refusal usually means the subscription or a plan changed meanwhile: show them as now.
      void refresh();
      void qc.invalidateQueries({ queryKey: plansKey(orgId) });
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

/**
 * Setup billing and opening. A refusal is left to the dialog to show (`error`); either way the
 * shop and its subscription are read again, since they are what the API judged.
 */
function useSetupMutation<B, R>(id: string, call: (body: B) => Promise<R>) {
  const orgId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: B) => call(body),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: platformShopKey(orgId, id) });
      void qc.invalidateQueries({ queryKey: shopKey(orgId, PLATFORM_INVOICES_KEY) });
    },
  });
}

export function useCreateSetupInvoice(id: string) {
  return useSetupMutation(id, async (body: SetupInvoiceBody) =>
    unwrapServerAction(await createSetupInvoiceAction(id, body))
  );
}

export function useOpenShop(id: string) {
  return useSetupMutation(id, async (body: OpenShopBody) =>
    unwrapServerAction(await openShopAction(id, body))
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

/**
 * Closes or reopens the shop. A refusal is left to the dialog to show (`error`); a 404 or 409
 * also means the page is out of date, so the shop is read again.
 */
export function useSetPlatformShopStatus(id: string) {
  const orgId = useShopId();
  const qc = useQueryClient();
  const key = platformShopKey(orgId, id);
  return useMutation({
    mutationFn: async (status: PlatformShop["status"]) =>
      unwrapServerAction(await setPlatformShopStatusAction(id, status)),
    onSuccess: (shop) => {
      // The list and the other operator screens name the status: stale until opened again.
      void qc.invalidateQueries({ queryKey: shopKey(orgId), refetchType: "none" });
      qc.setQueryData(key, shop);
      // Closing a shop stops its billing.
      void qc.invalidateQueries({ queryKey: platformShopKey(orgId, id, "subscription") });
      toast.success(shop.status === "active" ? "Toko diaktifkan kembali" : "Toko dinonaktifkan");
    },
    onError: (error) => {
      if (isOutdated(error)) void qc.invalidateQueries({ queryKey: key, exact: true });
    },
  });
}

/**
 * Deletes the shop. Nothing about it is read again while the page is still up (a 404 would flash
 * "Toko tidak ditemukan"); what was cached about it is dropped when the page goes away.
 */
export function useDeletePlatformShop(id: string) {
  const orgId = useShopId();
  const qc = useQueryClient();
  const deleted = useRef(false);
  useEffect(
    () => () => {
      if (deleted.current) qc.removeQueries({ queryKey: platformShopKey(orgId, id) });
    },
    [qc, orgId, id]
  );
  return useMutation({
    mutationFn: async (confirmSlug: string) =>
      unwrapServerAction(await deletePlatformShopAction(id, confirmSlug)),
    onSuccess: ({ domain }) => {
      deleted.current = true;
      void qc.invalidateQueries({ queryKey: shopKey(orgId), refetchType: "none" });
      toast.success(
        "Toko dihapus",
        domain ? { description: `Hapus juga domain ${domain} dari Vercel.` } : undefined
      );
    },
    onError: (error) => {
      if (isOutdated(error)) {
        void qc.invalidateQueries({ queryKey: platformShopKey(orgId, id), exact: true });
      }
    },
  });
}

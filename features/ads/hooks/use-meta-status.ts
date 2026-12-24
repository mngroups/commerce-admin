"use client";

import { unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { shopKey, useShopId } from "@/features/shop/shop-context";
import { toast } from "@/lib/toast";

import {
  completeMetaAction,
  connectMetaAction,
  disconnectMetaAction,
  getMetaAccountsAction,
  getMetaStatusAction,
  pickMetaAccountAction,
} from "../actions/meta.actions";
import { ADS_REPORT_KEY } from "./use-ads-report";

export const META_STATUS_KEY = "ads-meta";

export function useMetaStatus(enabled: boolean) {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, META_STATUS_KEY),
    queryFn: () => getMetaStatusAction(),
    staleTime: 30_000,
    enabled,
  });
}

/** The ad accounts of the connected Meta login; asked for only while the picker is open. */
export function useMetaAccounts(enabled: boolean) {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, META_STATUS_KEY, "accounts"),
    queryFn: () => getMetaAccountsAction(),
    enabled,
  });
}

/** A change to the connection also changes what the report shows (Biaya, the notes). */
function useRefresh() {
  const shopId = useShopId();
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: shopKey(shopId, META_STATUS_KEY) }),
      qc.invalidateQueries({ queryKey: shopKey(shopId, ADS_REPORT_KEY) }),
    ]);
}

const onError = (error: unknown) => toast.error(getErrorMessage(error));

export function useConnectMeta() {
  return useMutation({
    mutationFn: async () => unwrapServerAction(await connectMetaAction()),
    onSuccess: ({ url }) => window.location.assign(url),
    onError,
  });
}

export function useCompleteMeta() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async (input: { code: string; state: string }) =>
      unwrapServerAction(await completeMetaAction(input)),
    onSuccess: refresh,
    onError,
  });
}

export function usePickMetaAccount() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async (adAccountId: string) =>
      unwrapServerAction(await pickMetaAccountAction(adAccountId)),
    onSuccess: refresh,
    onError,
  });
}

export function useDisconnectMeta() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async () => unwrapServerAction(await disconnectMetaAction()),
    onSuccess: refresh,
    onError,
  });
}

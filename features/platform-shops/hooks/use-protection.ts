"use client";

import { unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { shopKey, useShopId } from "@/features/shop/shop-context";
import { toast } from "@/lib/toast";

import {
  getProtectionAction,
  listShopRefundsAction,
  retryRefundAction,
  setProtectionAction,
  settleRefundAction,
} from "../actions/platform-shops.actions";
import type { ProtectionBody, ShopRefundParams } from "../protection-schema";
import { platformShopKey } from "./use-platform-shop";
import { PLATFORM_SHOPS_KEY } from "./use-platform-shops";

export function useProtection(id: string) {
  const orgId = useShopId();
  return useQuery({
    queryKey: platformShopKey(orgId, id, "protection"),
    queryFn: () => getProtectionAction(id),
    staleTime: 0,
  });
}

export function useShopRefunds(id: string, params: ShopRefundParams) {
  const orgId = useShopId();
  return useQuery({
    queryKey: platformShopKey(orgId, id, "refunds", params),
    queryFn: () => listShopRefundsAction(id, params),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}

/** An action answers the whole protection view; the shops list badges follow it. */
export function useSetProtection(id: string) {
  const orgId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: ProtectionBody) =>
      unwrapServerAction(await setProtectionAction(id, body)),
    onSuccess: (view) => {
      qc.setQueryData(platformShopKey(orgId, id, "protection"), view);
      void qc.invalidateQueries({ queryKey: platformShopKey(orgId, id), exact: true });
      void qc.invalidateQueries({
        queryKey: shopKey(orgId, PLATFORM_SHOPS_KEY),
        refetchType: "none",
      });
      toast.success("Perlindungan pembeli diperbarui");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

function useRefundMutation<V>(
  id: string,
  call: (variables: V) => Promise<unknown>,
  success: string
) {
  const orgId = useShopId();
  const qc = useQueryClient();
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: platformShopKey(orgId, id, "refunds") });
    void qc.invalidateQueries({ queryKey: platformShopKey(orgId, id, "protection") });
  };
  return useMutation({
    mutationFn: call,
    onSuccess: () => {
      refresh();
      toast.success(success);
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
      // A refusal usually means the refund moved on meanwhile: show where it is now.
      refresh();
    },
  });
}

export function useRetryRefund(id: string) {
  return useRefundMutation(
    id,
    async (refundId: string) => unwrapServerAction(await retryRefundAction(refundId)),
    "Refund dikirim ulang"
  );
}

export function useSettleRefund(id: string) {
  return useRefundMutation(
    id,
    async (v: { refundId: string; note: string }) =>
      unwrapServerAction(await settleRefundAction(v.refundId, v.note)),
    "Refund dicatat selesai"
  );
}

"use client";

import { unwrapServerAction } from "@mono/auth";
import { useCan } from "@mono/auth/react";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { toast } from "@/lib/toast";

import {
  acceptRefundConsentAction,
  getRefundConsentAction,
  withdrawRefundConsentAction,
} from "../actions/refund-consent.actions";
import { shopKey, useShopId } from "../shop-context";

export const REFUND_CONSENT_KEY = "refund-consent";

/** The consent view; staff without `shop.settings:manage` never fetch it. */
export function useRefundConsent() {
  const shopId = useShopId();
  const allowed = useCan("shop.settings:manage");
  return useQuery({
    queryKey: shopKey(shopId, REFUND_CONSENT_KEY),
    queryFn: () => getRefundConsentAction(),
    enabled: allowed,
    staleTime: 30_000,
  });
}

/** Accepting answers the new view, which becomes the cache. */
export function useAcceptRefundConsent() {
  const shopId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (version: string) =>
      unwrapServerAction(await acceptRefundConsentAction(version)),
    onSuccess: (view) => qc.setQueryData(shopKey(shopId, REFUND_CONSENT_KEY), view),
    onError: (error) => {
      toast.error(getErrorMessage(error));
      // A 409 means the view moved on (another tab): read it again.
      return qc.invalidateQueries({ queryKey: shopKey(shopId, REFUND_CONSENT_KEY) });
    },
  });
}

/** Withdrawing answers 204, so the view is read again. */
export function useWithdrawRefundConsent() {
  const shopId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (_: undefined) => unwrapServerAction(await withdrawRefundConsentAction()),
    onSuccess: () => qc.invalidateQueries({ queryKey: shopKey(shopId, REFUND_CONSENT_KEY) }),
    onError: (error) => {
      toast.error(getErrorMessage(error));
      return qc.invalidateQueries({ queryKey: shopKey(shopId, REFUND_CONSENT_KEY) });
    },
  });
}

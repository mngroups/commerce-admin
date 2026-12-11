"use client";

import { unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { toast } from "@/lib/toast";

import {
  connectPaymentAccountAction,
  disconnectPaymentAccountAction,
  getPaymentAccountAction,
} from "../actions/payment-account.actions";
import type { PaymentAccount, PaymentAccountForm, PaymentAccountState } from "../schema";
import { shopKey, useShopId } from "../shop-context";

export const PAYMENT_ACCOUNT_KEY = "payment-account";

export function usePaymentAccount() {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, PAYMENT_ACCOUNT_KEY),
    queryFn: () => getPaymentAccountAction(),
    staleTime: 30_000,
  });
}

/** Connect and disconnect answer the account (or null), which becomes the cache. */
function useAccountMutation<A>(fn: (arg: A) => Promise<PaymentAccount | null>) {
  const shopId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (account) => {
      const state: PaymentAccountState = { available: true, account };
      qc.setQueryData(shopKey(shopId, PAYMENT_ACCOUNT_KEY), state);
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

export function useConnectPaymentAccount() {
  return useAccountMutation(async (keys: PaymentAccountForm) =>
    unwrapServerAction(await connectPaymentAccountAction(keys))
  );
}

export function useDisconnectPaymentAccount() {
  return useAccountMutation(async (_: undefined) =>
    unwrapServerAction(await disconnectPaymentAccountAction())
  );
}

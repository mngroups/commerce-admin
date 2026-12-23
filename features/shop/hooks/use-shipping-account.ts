"use client";

import { unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { toast } from "@/lib/toast";

import {
  checkQuotaAction,
  checkShippingAction,
  connectShippingAction,
  disconnectShippingAction,
  getShippingAccountAction,
  tryCourierAction,
  updateBiteshipPlanAction,
  updateCodAction,
  updateShippingAction,
} from "../actions/shipping-account.actions";
import type {
  BiteshipPlanForm,
  CodSettings,
  ConnectShippingForm,
  ShippingDetailsForm,
  ShippingSettings,
  ShippingState,
  TryCourierForm,
} from "../schema";
import { shopKey, useShopId } from "../shop-context";

export const SHIPPING_ACCOUNT_KEY = "shipping-account";

export function useShippingAccount() {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, SHIPPING_ACCOUNT_KEY),
    queryFn: () => getShippingAccountAction(),
    staleTime: 30_000,
  });
}

/** Every change answers the new settings, which become the cache. */
function useSettingsMutation<A>(fn: (arg: A) => Promise<ShippingSettings>) {
  const shopId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (settings) => {
      const state: ShippingState = { available: true, settings };
      qc.setQueryData(shopKey(shopId, SHIPPING_ACCOUNT_KEY), state);
      // Whether an order can get a courier depends on this account.
      return qc.invalidateQueries({ queryKey: shopKey(shopId, "orders") });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

export function useConnectShipping() {
  return useSettingsMutation(async (form: ConnectShippingForm) =>
    unwrapServerAction(await connectShippingAction(form))
  );
}

export function useUpdateShipping() {
  return useSettingsMutation(async (form: ShippingDetailsForm) =>
    unwrapServerAction(await updateShippingAction(form))
  );
}

export function useUpdateCod() {
  return useSettingsMutation(async (cod: CodSettings) =>
    unwrapServerAction(await updateCodAction(cod))
  );
}

export function useDisconnectShipping() {
  return useSettingsMutation(async (_: undefined) =>
    unwrapServerAction(await disconnectShippingAction())
  );
}

export function useCheckShipping() {
  return useSettingsMutation(async (_: undefined) =>
    unwrapServerAction(await checkShippingAction())
  );
}

/** Prices and a trial booking with a test key; touches no order. */
export function useTryCourier() {
  return useMutation({
    mutationFn: async (form: TryCourierForm) => unwrapServerAction(await tryCourierAction(form)),
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

export function useUpdateBiteshipPlan() {
  return useSettingsMutation(async (form: BiteshipPlanForm) =>
    unwrapServerAction(await updateBiteshipPlanAction(form))
  );
}

export function useCheckQuota() {
  return useSettingsMutation(async (_: undefined) => unwrapServerAction(await checkQuotaAction()));
}

"use client";

import { unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { shopKey, useShopId } from "@/features/shop/shop-context";
import { toast } from "@/lib/toast";

import {
  createVoucherAction,
  listVouchersAction,
  updateVoucherAction,
} from "../actions/vouchers.actions";
import type { VoucherBody, VoucherListParams, VoucherPatch } from "../schema";

export const VOUCHERS_KEY = "vouchers";

export function useVouchers(params: VoucherListParams) {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, VOUCHERS_KEY, params),
    queryFn: () => listVouchersAction(params),
    staleTime: 0,
    placeholderData: (prev) => prev,
  });
}

function useVoucherMutation<V>(run: (vars: V) => Promise<unknown>) {
  const shopId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: () => qc.invalidateQueries({ queryKey: shopKey(shopId, VOUCHERS_KEY) }),
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

export const useCreateVoucher = () =>
  useVoucherMutation(async (body: VoucherBody) =>
    unwrapServerAction(await createVoucherAction(body))
  );

export const useUpdateVoucher = () =>
  useVoucherMutation(async ({ id, body }: { id: string; body: VoucherPatch }) =>
    unwrapServerAction(await updateVoucherAction(id, body))
  );

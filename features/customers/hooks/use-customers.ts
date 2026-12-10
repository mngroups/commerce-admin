"use client";

import { unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { shopKey, useShopId } from "@/features/shop/shop-context";
import { toast } from "@/lib/toast";

import {
  getCustomerAction,
  listCustomersAction,
  updateCustomerNoteAction,
} from "../actions/customers.actions";
import type { CustomerListParams } from "../schema";

export const CUSTOMERS_KEY = "customers";

export function useCustomers(params: CustomerListParams) {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, CUSTOMERS_KEY, "list", params),
    queryFn: () => listCustomersAction(params),
    staleTime: 0,
    placeholderData: (prev) => prev,
  });
}

export function useCustomer(buyerId: string) {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, CUSTOMERS_KEY, "detail", buyerId),
    queryFn: () => getCustomerAction(buyerId),
  });
}

export function useUpdateCustomerNote() {
  const shopId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ buyerId, note }: { buyerId: string; note: string }) =>
      unwrapServerAction(await updateCustomerNoteAction(buyerId, note)),
    onSuccess: () => qc.invalidateQueries({ queryKey: shopKey(shopId, CUSTOMERS_KEY) }),
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

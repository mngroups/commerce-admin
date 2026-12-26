"use client";

import { ApiError, unwrapServerAction } from "@mono/auth";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { shopKey, useShopId } from "@/features/shop/shop-context";

import {
  getPlanAction,
  listPlanChangesAction,
  updatePlanAction,
} from "../actions/platform-plans.actions";
import type { PlanPatchBody } from "../schema";

/** Shared with the plan list the shop screens read (`usePlans`), so a save refreshes both. */
export const PLATFORM_PLANS_KEY = "platform-plans";

export function usePlan(code: string) {
  const orgId = useShopId();
  return useQuery({
    queryKey: shopKey(orgId, PLATFORM_PLANS_KEY, code),
    queryFn: () => getPlanAction(code),
    staleTime: 0,
  });
}

export function usePlanChanges(code: string) {
  const orgId = useShopId();
  return useQuery({
    queryKey: shopKey(orgId, PLATFORM_PLANS_KEY, code, "changes"),
    queryFn: () => listPlanChangesAction(code),
    staleTime: 0,
  });
}

/** A refusal is left to the dialog to show (`error`). */
export function useUpdatePlan(code: string) {
  const orgId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: PlanPatchBody) =>
      unwrapServerAction(await updatePlanAction(code, body)),
    onSuccess: (plan) => {
      qc.setQueryData(shopKey(orgId, PLATFORM_PLANS_KEY, code), plan);
      // The list, the history and (the badge moved) the other plans.
      void qc.invalidateQueries({ queryKey: shopKey(orgId, PLATFORM_PLANS_KEY) });
    },
    onError: (error) => {
      if (!(error instanceof ApiError && error.status === 409)) return;
      // Someone else saved: their change belongs in the history and the list.
      const key = shopKey(orgId, PLATFORM_PLANS_KEY);
      void qc.invalidateQueries({ queryKey: key, exact: true });
      void qc.invalidateQueries({ queryKey: [...key, code, "changes"] });
    },
  });
}

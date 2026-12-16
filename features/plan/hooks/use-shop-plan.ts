"use client";

import { useQuery } from "@tanstack/react-query";

import { shopKey, useShopId } from "@/features/shop/shop-context";

import { getShopPlanAction, getStaffUsageAction } from "../actions/plan.actions";

export const SHOP_PLAN_KEY = "shop-plan";
export const STAFF_USAGE_KEY = "staff-usage";

/** The shop's plan, limits and usage; product and domain screens read it to lock actions. */
export function useShopPlan() {
  const shopId = useShopId();
  return useQuery({ queryKey: shopKey(shopId, SHOP_PLAN_KEY), queryFn: () => getShopPlanAction() });
}

/** Staff in use, apart from the plan: it is counted elsewhere and may be slow or missing. */
export function useStaffUsage() {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, STAFF_USAGE_KEY),
    queryFn: () => getStaffUsageAction(),
    staleTime: 0,
  });
}

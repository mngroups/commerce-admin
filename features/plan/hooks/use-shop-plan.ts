"use client";

import { useQuery } from "@tanstack/react-query";

import { shopKey, useShopId } from "@/features/shop/shop-context";

import { getShopPlanAction } from "../actions/plan.actions";

export const SHOP_PLAN_KEY = "shop-plan";

/** The shop's plan, limits and usage; product and domain screens read it to lock actions. */
export function useShopPlan() {
  const shopId = useShopId();
  return useQuery({ queryKey: shopKey(shopId, SHOP_PLAN_KEY), queryFn: () => getShopPlanAction() });
}

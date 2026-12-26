"use client";

import { usePermissionsState } from "@mono/auth/react";

import { useSingleShop } from "@/features/shop/shop-context";

/**
 * Whether the user is an MN operator with no shop permission at all: the seller Dashboard has
 * nothing for them. Unknown permissions (null, the check failed) count as a seller.
 */
export function useOperatorOnly(): boolean {
  const { granted } = usePermissionsState();
  const singleShop = useSingleShop();
  if (singleShop || !granted) return false;
  const permissions = [...granted];
  return (
    permissions.some((p) => p.startsWith("platform.")) &&
    !permissions.some((p) => p.startsWith("shop."))
  );
}

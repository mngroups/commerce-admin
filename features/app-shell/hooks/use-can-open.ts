"use client";

import { usePermissions } from "@mono/auth/react";

import { useSingleShop } from "@/features/shop/shop-context";

import { SAAS_ONLY_HREFS } from "../constants/menu-items";

/**
 * Whether the user may open a screen, the same way the sidebar decides: route permissions,
 * plus the SaaS-only screens a single-shop deployment never shows. Shared by the menu and
 * the Panduan page, so a guide can never point at a screen the menu hides.
 */
export function useCanOpen(): (href: string) => boolean {
  const { canAccessRoute } = usePermissions();
  const singleShop = useSingleShop();
  return (href: string) => !(singleShop && SAAS_ONLY_HREFS.includes(href)) && canAccessRoute(href);
}

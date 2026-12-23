"use client";

import { createContext, type ReactNode, useContext } from "react";

type ShopContextValue = { shopId: string | null; singleShop: boolean };

const ShopContext = createContext<ShopContextValue | null>(null);

/**
 * The active shop and the deployment mode, from the server. `shopId` is the shop being managed
 * (picked in the shop switcher; the org's id on a jual-putus deployment), or null while none
 * is (the "Pilih toko" screen).
 */
export function ShopProvider({
  shopId,
  singleShop,
  children,
}: {
  shopId: string | null;
  singleShop: boolean;
  children: ReactNode;
}) {
  return <ShopContext.Provider value={{ shopId, singleShop }}>{children}</ShopContext.Provider>;
}

function useShopContext(): ShopContextValue {
  const value = useContext(ShopContext);
  if (!value) throw new Error("useShopId must be used inside ShopProvider");
  return value;
}

/** The active shop id. Every shop-data query key starts with it (see `shopKey`). */
export function useShopId(): string {
  const { shopId } = useShopContext();
  if (!shopId) throw new Error("Toko aktif tidak ditemukan");
  return shopId;
}

/** The active shop id, or null while none is chosen: for the shell, which renders either way. */
export function useActiveShopId(): string | null {
  return useShopContext().shopId;
}

/** True for a jual-putus deployment (one shop): SaaS-only screens and fields are hidden. */
export function useSingleShop(): boolean {
  return useShopContext().singleShop;
}

/**
 * React Query key for shop data. The shop id comes first, so after a shop (or org) switch no
 * cached entry of the previous shop can answer a query of the new one.
 */
export function shopKey(shopId: string, ...rest: unknown[]): unknown[] {
  return ["shop", shopId, ...rest];
}

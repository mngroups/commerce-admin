"use client";

import { Skeleton } from "@mono/ui";
import { useEffect, useRef } from "react";

import { useSwitchShop } from "../hooks/use-switch-shop";

/**
 * Shown in place of the page while the saved shop is no longer the member's but exactly one
 * shop is: a Server Component cannot rewrite the cookie, so this saves that shop, which
 * re-renders the layout. Until then every seller call would carry the stale shop.
 */
export function ActiveShopSync({ shopId }: { shopId: string }) {
  const { mutate } = useSwitchShop();
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    mutate(shopId);
  }, [mutate, shopId]);
  return (
    <div data-testid="active-shop-sync" className="space-y-4">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

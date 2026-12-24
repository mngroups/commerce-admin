"use client";

import { Skeleton } from "@mono/ui";
import { getErrorMessage } from "@mono/utils";
import { useEffect, useRef } from "react";

import { ListError } from "@/components/list-states";

import { useSwitchShop } from "../hooks/use-switch-shop";

/**
 * Shown in place of the page while the saved shop is no longer the member's but exactly one
 * shop is: a Server Component cannot rewrite the cookie, so this saves that shop, which
 * re-renders the layout. Until then every seller call would carry the stale shop. A failure
 * offers "Coba lagi".
 */
export function ActiveShopSync({ shopId }: { shopId: string }) {
  const { mutate, isError, error } = useSwitchShop();
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    mutate(shopId);
  }, [mutate, shopId]);
  if (isError) {
    return <ListError message={getErrorMessage(error)} onRetry={() => mutate(shopId)} />;
  }
  return (
    <div data-testid="active-shop-sync" className="space-y-4">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

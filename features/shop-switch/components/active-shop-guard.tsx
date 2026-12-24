"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useShopId } from "@/features/shop/shop-context";
import { setMutationGuard } from "@/lib/query/mutation-guard";
import { toast } from "@/lib/toast";

import { getActiveShopCookie } from "../actions/shop-switch.actions";

export const SHOP_CHANGED_MESSAGE = "Toko aktif berubah di tab lain. Halaman dimuat ulang.";
const TOAST_ID = "active-shop-changed";

class ShopChangedError extends Error {
  constructor() {
    super(SHOP_CHANGED_MESSAGE);
    this.name = "ShopChangedError";
  }
}

/**
 * Server Actions read the active-shop cookie when they run, so a tab still showing shop X after
 * another tab picked shop Y would write into Y. This guard compares the tab's shop with the
 * cookie when the tab comes back into view and before every mutation (through the app's mutation
 * cache, `lib/query/mutation-guard.ts`). On a difference it refuses the mutation, says so and
 * reloads the page under the cookie's shop. No cookie: the API picks the member's only shop.
 * Mounted by the protected layout only while a shop of the shop list is being managed.
 */
export function ActiveShopGuard() {
  const shopId = useShopId();
  const router = useRouter();
  const cache = useQueryClient().getMutationCache();

  useEffect(() => {
    const changed = async () => {
      const cookie = await getActiveShopCookie();
      return cookie !== null && cookie !== shopId;
    };
    const reload = () => {
      toast.error(SHOP_CHANGED_MESSAGE, { id: TOAST_ID });
      router.refresh();
    };
    const unregister = setMutationGuard(cache, {
      check: async () => {
        if (!(await changed())) return;
        router.refresh();
        throw new ShopChangedError();
      },
      unhandled: (error) => {
        if (error instanceof ShopChangedError) toast.error(SHOP_CHANGED_MESSAGE, { id: TOAST_ID });
      },
    });
    const onShow = () => {
      if (document.visibilityState === "hidden") return;
      void changed().then(
        (yes) => yes && reload(),
        () => undefined
      );
    };
    window.addEventListener("focus", onShow);
    document.addEventListener("visibilitychange", onShow);
    return () => {
      unregister();
      window.removeEventListener("focus", onShow);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, [cache, router, shopId]);

  return null;
}

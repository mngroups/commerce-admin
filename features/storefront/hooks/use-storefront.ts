"use client";

import { unwrapServerAction } from "@mono/auth";
import type { StorefrontConfig } from "@mono/commerce";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { toast } from "@/lib/toast";

import { shopKey, useShopId } from "../../shop/shop-context";
import {
  getStorefrontAction,
  previewTokenAction,
  publishAction,
  saveDraftAction,
} from "../actions/storefront.actions";
import type { SellerView, StorefrontPageData } from "../schema";

export const STOREFRONT_KEY = "storefront";

export function useStorefront() {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, STOREFRONT_KEY),
    queryFn: () => getStorefrontAction(),
    staleTime: 30_000,
  });
}

/** Saving or publishing answers the whole seller view, which replaces the cached one. */
function useViewMutation<A>(run: (arg: A) => Promise<SellerView>, done?: string) {
  const shopId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: (view) => {
      qc.setQueryData<StorefrontPageData>(shopKey(shopId, STOREFRONT_KEY), (prev) =>
        prev ? { ...prev, view } : prev
      );
      if (done) toast.success(done);
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

/** Quiet on success: the draft saves itself while the seller edits. */
export function useSaveDraft() {
  return useViewMutation(async (config: StorefrontConfig) =>
    unwrapServerAction(await saveDraftAction(config))
  );
}

export function usePublish() {
  return useViewMutation<undefined>(
    async () => unwrapServerAction(await publishAction()),
    "Tampilan toko diterbitkan"
  );
}

/** A fresh preview token each call; never cached. */
export function usePreviewToken() {
  return useMutation({
    mutationFn: async () => unwrapServerAction(await previewTokenAction()),
  });
}

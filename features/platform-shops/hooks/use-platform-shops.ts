"use client";

import { ApiError, unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { shopKey, useShopId } from "@/features/shop/shop-context";
import { toast } from "@/lib/toast";

import {
  createPlatformShopAction,
  listPlatformShopsAction,
} from "../actions/platform-shops.actions";
import type { CreateShopBody, PlatformShopListParams } from "../schema";
import { plansKey } from "./use-platform-shop";

/** Keyed under the active org too: the permission to see this list belongs to it. */
export const PLATFORM_SHOPS_KEY = "platform-shops";

export function usePlatformShops(params: PlatformShopListParams) {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, PLATFORM_SHOPS_KEY, params),
    queryFn: () => listPlatformShopsAction(params),
    staleTime: 0,
    placeholderData: (prev) => prev,
  });
}

export type CreatedInfo = { ownerName: string | null; password: string | null };

const createdShopId = (data: unknown) =>
  typeof data === "object" && data !== null && "shop_id" in data;

/**
 * Creates a shop. `onCreated` hands over the new owner's one-time password (never cached: the
 * mutation answers nothing). `onOwnerFailed` fires when the shop exists but its owner could not be
 * added (502 with `data.shop_id`): the list is refreshed and the operator is pointed to the Pemilik
 * card in that shop's detail.
 */
export function useCreatePlatformShop(
  onCreated?: (info: CreatedInfo) => void,
  onOwnerFailed?: () => void
) {
  const shopId = useShopId();
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: shopKey(shopId, PLATFORM_SHOPS_KEY) });
  return useMutation({
    gcTime: 0,
    mutationFn: async (body: CreateShopBody) => {
      try {
        const { owner_temporary_password: password } = unwrapServerAction(
          await createPlatformShopAction(body)
        );
        onCreated?.({ ownerName: body.owner_name ?? null, password: password ?? null });
      } catch (error) {
        if (error instanceof ApiError && error.status === 502 && createdShopId(error.data)) {
          toast.error(
            `${error.message}. Tambahkan pemilik lewat kartu Pemilik di detail toko itu.`
          );
          onOwnerFailed?.();
          return;
        }
        throw error;
      }
    },
    onSuccess: refresh,
    onError: (error) => {
      toast.error(getErrorMessage(error));
      // A refused plan may have just gone off sale: offer what is sold now.
      void qc.invalidateQueries({ queryKey: plansKey(shopId) });
    },
  });
}

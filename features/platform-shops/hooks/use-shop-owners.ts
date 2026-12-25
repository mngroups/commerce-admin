"use client";

import { unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useShopId } from "@/features/shop/shop-context";
import { toast } from "@/lib/toast";

import {
  addShopOwnerAction,
  listShopOwnersAction,
  removeShopOwnerAction,
} from "../actions/shop-owners.actions";
import type { AddOwnerBody } from "../owner-schema";
import { platformShopKey } from "./use-platform-shop";

export function useShopOwners(shopId: string) {
  const orgId = useShopId();
  return useQuery({
    queryKey: platformShopKey(orgId, shopId, "owners"),
    queryFn: () => listShopOwnersAction(shopId),
    staleTime: 0,
  });
}

function useOwnersRefresh(shopId: string) {
  const orgId = useShopId();
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: platformShopKey(orgId, shopId, "owners") });
}

export type AddedInfo = { name: string; password: string | null };

/**
 * Adds an owner. `onAdded` hands over a new account's one-time password (never cached: the
 * mutation answers nothing).
 */
export function useAddShopOwner(shopId: string, onAdded: (info: AddedInfo) => void) {
  const refresh = useOwnersRefresh(shopId);
  return useMutation({
    gcTime: 0,
    mutationFn: async (body: AddOwnerBody) => {
      const { temporary_password: password } = unwrapServerAction(
        await addShopOwnerAction(shopId, body)
      );
      onAdded({ name: body.name, password: password ?? null });
    },
    onSuccess: refresh,
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

export function useRemoveShopOwner(shopId: string) {
  const refresh = useOwnersRefresh(shopId);
  return useMutation({
    mutationFn: async (userId: string) =>
      unwrapServerAction(await removeShopOwnerAction(shopId, userId)),
    onSuccess: () => {
      toast.success("Akses dicabut");
      return refresh();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
      // A refusal usually means the list changed meanwhile: show what it is now.
      void refresh();
    },
  });
}

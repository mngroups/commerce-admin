"use client";

import { unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { shopKey, useShopId } from "@/features/shop/shop-context";
import { toast } from "@/lib/toast";

import {
  createCategoryAction,
  deleteCategoryAction,
  listCategoriesAction,
  updateCategoryAction,
} from "../actions/categories.actions";
import type { CategoryBody } from "../schema";

export function useCategories() {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, "categories"),
    queryFn: () => listCategoriesAction(),
    staleTime: 30_000,
  });
}

function useCategoryMutation<V>(run: (vars: V) => Promise<unknown>) {
  const shopId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: () => qc.invalidateQueries({ queryKey: shopKey(shopId, "categories") }),
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

export const useCreateCategory = () =>
  useCategoryMutation(async (body: CategoryBody) =>
    unwrapServerAction(await createCategoryAction(body))
  );

export const useUpdateCategory = () =>
  useCategoryMutation(async ({ id, body }: { id: string; body: CategoryBody }) =>
    unwrapServerAction(await updateCategoryAction(id, body))
  );

export const useDeleteCategory = () =>
  useCategoryMutation(async (id: string) => unwrapServerAction(await deleteCategoryAction(id)));

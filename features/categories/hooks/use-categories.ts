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
import type { Category, CategoryBody } from "../schema";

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

/**
 * Saves a dragged order: numbers the categories 0..n-1 (which also clears duplicate positions)
 * and patches only the ones that moved. The list shows the new order at once; a failure
 * toasts and refetches what was saved.
 */
export function useReorderCategories() {
  const shopId = useShopId();
  const qc = useQueryClient();
  const key = shopKey(shopId, "categories");
  return useMutation({
    mutationFn: async (ordered: Category[]) => {
      const moved = ordered
        .map((c, position) => ({ c, position }))
        .filter(({ c, position }) => c.position !== position);
      await Promise.all(
        moved.map(async ({ c, position }) =>
          unwrapServerAction(await updateCategoryAction(c.id, { name: c.name, position }))
        )
      );
    },
    onMutate: async (ordered) => {
      await qc.cancelQueries({ queryKey: key });
      qc.setQueryData<Category[]>(
        key,
        ordered.map((c, position) => ({ ...c, position }))
      );
    },
    onError: (error) => toast.error(getErrorMessage(error)),
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  });
}

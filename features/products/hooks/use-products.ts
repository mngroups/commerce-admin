"use client";

import { type ServerActionResult, unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { SHOP_PLAN_KEY } from "@/features/plan/hooks/use-shop-plan";
import { shopKey, useShopId } from "@/features/shop/shop-context";
import { toast } from "@/lib/toast";

import {
  addMediaAction,
  adjustStockAction,
  archiveProductAction,
  createProductAction,
  deleteMediaAction,
  getProductAction,
  listMovementsAction,
  listProductsAction,
  reorderMediaAction,
  replaceVariantsAction,
  updateProductAction,
} from "../actions/products.actions";
import type {
  AdjustStockBody,
  CreateProductBody,
  MovementListParams,
  ProductListParams,
  ProductPatch,
  VariantBody,
} from "../schema";

export function useProducts(params: ProductListParams) {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, "products", "list", params),
    queryFn: () => listProductsAction(params),
    staleTime: 0,
    placeholderData: keepPreviousData,
  });
}

export function useProduct(id: string) {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, "products", "detail", id),
    queryFn: () => getProductAction(id),
  });
}

export function useMovements(params: MovementListParams) {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, "movements", params),
    queryFn: () => listMovementsAction(params),
    staleTime: 0,
    placeholderData: keepPreviousData,
  });
}

/**
 * A catalog mutation: unwraps the Server Action result, refreshes the shop's products and the
 * Stok page's list (names, photos, variants and archiving all show there, plus `also`
 * prefixes), and toasts the API's refusal message as-is.
 */
function useCatalogMutation<V, T>(
  run: (vars: V) => Promise<ServerActionResult<T>>,
  also: string[] = []
) {
  const shopId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: V) => unwrapServerAction(await run(vars)),
    onSuccess: () =>
      Promise.all(
        ["products", "stock", ...also].map((key) =>
          qc.invalidateQueries({ queryKey: shopKey(shopId, key) })
        )
      ),
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

/** Creating, archiving and status changes move the plan's product usage (see `productLock`). */
export const useCreateProduct = () =>
  useCatalogMutation((body: CreateProductBody) => createProductAction(body), [SHOP_PLAN_KEY]);

export const useUpdateProduct = () =>
  useCatalogMutation(
    ({ id, patch }: { id: string; patch: ProductPatch }) => updateProductAction(id, patch),
    [SHOP_PLAN_KEY]
  );

export const useReplaceVariants = () =>
  useCatalogMutation(({ id, variants }: { id: string; variants: VariantBody[] }) =>
    replaceVariantsAction(id, variants)
  );

export const useArchiveProduct = () =>
  useCatalogMutation((id: string) => archiveProductAction(id), [SHOP_PLAN_KEY]);

export const useAddMedia = () =>
  useCatalogMutation(({ id, media }: { id: string; media: { s3_key: string; alt: string } }) =>
    addMediaAction(id, media)
  );

export const useReorderMedia = () =>
  useCatalogMutation(({ id, ids }: { id: string; ids: string[] }) => reorderMediaAction(id, ids));

export const useDeleteMedia = () =>
  useCatalogMutation(({ id, mediaId }: { id: string; mediaId: string }) =>
    deleteMediaAction(id, mediaId)
  );

export const useAdjustStock = () =>
  useCatalogMutation((body: AdjustStockBody) => adjustStockAction(body), ["movements"]);

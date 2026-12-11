"use server";

import { ApiError, presignResponseSchema, toUploadTarget, wrapServerAction } from "@mono/auth";
import { z } from "zod";

import { apiData } from "@/lib/api";
import { mediaUrl } from "@/lib/env";

import {
  type AdjustStockBody,
  type ApiProduct,
  apiProductSchema,
  type CreateProductBody,
  type MovementListParams,
  type Product,
  type ProductList,
  type ProductListParams,
  type ProductPatch,
  productListSchema,
  type StockMovementList,
  stockLevelSchema,
  stockMovementListSchema,
  type VariantBody,
} from "../schema";

const PRODUCTS = "/v1/catalog/products";
const productPath = (id: string) => `${PRODUCTS}/${encodeURIComponent(id)}`;
const json = (method: string, body: unknown) => ({ method, body: JSON.stringify(body) });

/** Media in display order, each with its public URL. */
function withUrls(product: ApiProduct): Product {
  const media = [...product.media]
    .sort((a, b) => a.position - b.position)
    .map((m) => ({ ...m, url: mediaUrl(m.s3_key) }));
  return { ...product, media };
}

const productCall = async (path: string, init: { method: string; body?: string }) =>
  withUrls(await apiData(path, init, apiProductSchema));

export async function listProductsAction(params: ProductListParams): Promise<ProductList> {
  const list = await apiData(PRODUCTS, { method: "GET", params }, productListSchema);
  return {
    ...list,
    items: list.items.map((p) => ({
      ...p,
      cover_url: p.cover_s3_key ? mediaUrl(p.cover_s3_key) : null,
    })),
  };
}

export async function getProductAction(id: string): Promise<Product> {
  return productCall(productPath(id), { method: "GET" });
}

export async function createProductAction(body: CreateProductBody) {
  return wrapServerAction(() => productCall(PRODUCTS, json("POST", body)));
}

export async function updateProductAction(id: string, patch: ProductPatch) {
  return wrapServerAction(() => productCall(productPath(id), json("PATCH", patch)));
}

export async function replaceVariantsAction(id: string, variants: VariantBody[]) {
  return wrapServerAction(() =>
    productCall(`${productPath(id)}/variants`, json("PUT", { variants }))
  );
}

/** Archives (the API's DELETE keeps the product for past orders). */
export async function archiveProductAction(id: string) {
  return wrapServerAction(() => apiData(productPath(id), { method: "DELETE" }, z.null()));
}

/**
 * Presigns one media upload. The queue's `uploadId` is the S3 key, because attaching the
 * media (`POST .../media`) takes the key, not the upload uuid.
 */
export async function presignMediaAction(file: { name: string; type: string; size: number }) {
  return wrapServerAction(async () => {
    const data = await apiData(
      "/v1/attachments/presign",
      json("POST", { filename: file.name, content_type: file.type, size: file.size }),
      presignResponseSchema
    );
    if (!data.s3_key) throw new ApiError("Gagal menyiapkan unggahan", 502);
    return { ...toUploadTarget(data), uploadId: data.s3_key };
  });
}

export async function addMediaAction(id: string, media: { s3_key: string; alt: string }) {
  return wrapServerAction(() => productCall(`${productPath(id)}/media`, json("POST", media)));
}

export async function reorderMediaAction(id: string, ids: string[]) {
  return wrapServerAction(() =>
    productCall(`${productPath(id)}/media/order`, json("PUT", { ids }))
  );
}

export async function deleteMediaAction(id: string, mediaId: string) {
  return wrapServerAction(() =>
    productCall(`${productPath(id)}/media/${encodeURIComponent(mediaId)}`, { method: "DELETE" })
  );
}

export async function adjustStockAction(body: AdjustStockBody) {
  return wrapServerAction(() => apiData("/v1/stock/adjust", json("POST", body), stockLevelSchema));
}

export async function listMovementsAction(params: MovementListParams): Promise<StockMovementList> {
  return apiData("/v1/stock/movements", { method: "GET", params }, stockMovementListSchema);
}

"use server";

import { ApiError, presignResponseSchema, toUploadTarget, wrapServerAction } from "@mono/auth";

import { apiData } from "@/lib/api";

import {
  type Addon,
  addonSchema,
  type Catalog,
  catalogSchema,
  type PageParams,
  type Purchase,
  type PurchaseList,
  purchaseListSchema,
  purchaseSchema,
} from "../schema";

const ADDONS = "/v1/shop/addons";
const PURCHASES = "/v1/shop/addon-purchases";
const enc = encodeURIComponent;

export async function getCatalogAction(): Promise<Catalog> {
  return apiData(ADDONS, { method: "GET" }, catalogSchema);
}

export async function getAddonAction(code: string): Promise<Addon> {
  return apiData(`${ADDONS}/${enc(code)}`, { method: "GET" }, addonSchema);
}

export async function listPurchasesAction(params: PageParams): Promise<PurchaseList> {
  return apiData(PURCHASES, { method: "GET", params }, purchaseListSchema);
}

export async function getPurchaseAction(id: string): Promise<Purchase> {
  return apiData(`${PURCHASES}/${enc(id)}`, { method: "GET" }, purchaseSchema);
}

export async function buyAddonAction(code: string, answers: Record<string, unknown>) {
  return wrapServerAction(() =>
    apiData(
      `${ADDONS}/${enc(code)}/purchases`,
      { method: "POST", body: JSON.stringify({ answers }) },
      purchaseSchema
    )
  );
}

export async function payPurchaseAction(id: string) {
  return wrapServerAction(() =>
    apiData(`${PURCHASES}/${enc(id)}/pay`, { method: "POST" }, purchaseSchema)
  );
}

export async function cancelPurchaseAction(id: string) {
  return wrapServerAction(() =>
    apiData(`${PURCHASES}/${enc(id)}/cancel`, { method: "POST" }, purchaseSchema)
  );
}

/** Presigns one material upload; the queue's `uploadId` is the S3 key the API stores. */
export async function presignMaterialAction(file: { name: string; type: string; size: number }) {
  return wrapServerAction(async () => {
    const data = await apiData(
      "/v1/attachments/presign",
      {
        method: "POST",
        body: JSON.stringify({ filename: file.name, content_type: file.type, size: file.size }),
      },
      presignResponseSchema
    );
    if (!data.s3_key) throw new ApiError("Gagal menyiapkan unggahan", 502);
    return { ...toUploadTarget(data), uploadId: data.s3_key };
  });
}

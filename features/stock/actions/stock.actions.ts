"use server";

import { apiData } from "@/lib/api";
import { mediaUrl } from "@/lib/env";

import { type StockLevelList, type StockLevelParams, stockLevelListSchema } from "../schema";

export async function listStockLevelsAction(params: StockLevelParams): Promise<StockLevelList> {
  const data = await apiData("/v1/stock/levels", { method: "GET", params }, stockLevelListSchema);
  return {
    total: data.total,
    items: data.items.map((r) => ({
      ...r,
      cover_url: r.cover_s3_key ? mediaUrl(r.cover_s3_key) : null,
    })),
  };
}

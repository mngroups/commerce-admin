import { z } from "zod";

/** GET /v1/stock/levels, one item: a variant with its product and stock numbers. */
export const stockLevelRowSchema = z.object({
  variant_id: z.string(),
  product_id: z.string(),
  product_name: z.string(),
  product_status: z.enum(["draft", "active"]),
  sku: z.string(),
  options: z.record(z.string(), z.string()),
  track_stock: z.boolean(),
  on_hand: z.number(),
  reserved: z.number(),
  available: z.number(),
  cover_s3_key: z.string().nullable(),
});
export const stockLevelListSchema = z.object({
  items: z.array(stockLevelRowSchema),
  total: z.number(),
});

export const STOCK_FILTERS = ["low", "out"] as const;
export const stockFilterSchema = z.enum(STOCK_FILTERS);
export type StockFilter = z.infer<typeof stockFilterSchema>;
export const STOCK_FILTER_LABEL: Record<StockFilter, string> = { low: "Menipis", out: "Habis" };

/** Mirrors the API's LOW_STOCK_AT: a tracked variant with 1..5 available is "low". */
export const LOW_STOCK_AT = 5;

export type StockLevelParams = {
  page: number;
  page_size: number;
  search?: string;
  filter?: StockFilter;
};

/** A row plus its photo's public URL, built on the server from MEDIA_BASE_URL. */
export type StockLevelRow = z.infer<typeof stockLevelRowSchema> & { cover_url: string | null };
export type StockLevelList = { items: StockLevelRow[]; total: number };

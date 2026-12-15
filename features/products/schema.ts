import { STOCK_MOVEMENT_TYPES } from "@mono/commerce";
import { z } from "zod";

import { intField } from "@/lib/form-fields";
import { optionalRupiahField, rupiahField } from "@/lib/money";

export const PRODUCT_STATUSES = ["draft", "active", "archived"] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];
export const productStatusSchema = z.enum(PRODUCT_STATUSES);

export const PRODUCT_STATUS_LABEL: Record<ProductStatus, string> = {
  draft: "Draf",
  active: "Aktif",
  archived: "Diarsipkan",
};

/** GET /v1/catalog/products, one item. */
export const productListItemSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  status: productStatusSchema,
  category_id: z.string().nullable(),
  platform_category_id: z.string().nullable(),
  variant_count: z.number(),
  price_min: z.number(),
  price_max: z.number(),
  stock_total: z.number(),
  cover_s3_key: z.string().nullable(),
  updated_at: z.string(),
});
export const productListSchema = z.object({
  items: z.array(productListItemSchema),
  total: z.number(),
});

export const variantSchema = z.object({
  id: z.string(),
  sku: z.string(),
  options: z.record(z.string(), z.string()),
  price: z.number(),
  compare_at_price: z.number().nullable(),
  weight_grams: z.number(),
  track_stock: z.boolean(),
  on_hand: z.number(),
  reserved: z.number(),
});

export const mediaSchema = z.object({
  id: z.string(),
  s3_key: z.string(),
  alt: z.string(),
  position: z.number(),
});

/** GET /v1/catalog/products/{id} (and every catalog mutation's response). */
export const apiProductSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  description: z.string(),
  category_id: z.string().nullable(),
  platform_category_id: z.string().nullable(),
  status: productStatusSchema,
  variants: z.array(variantSchema),
  media: z.array(mediaSchema),
  created_at: z.string(),
  updated_at: z.string(),
});

/** POST /v1/stock/adjust. */
export const stockLevelSchema = z.object({
  variant_id: z.string(),
  on_hand: z.number(),
  reserved: z.number(),
  available: z.number(),
});

/** GET /v1/stock/movements, one item. */
export const stockMovementSchema = z.object({
  id: z.string(),
  variant_id: z.string(),
  type: z.enum(STOCK_MOVEMENT_TYPES),
  qty: z.number(),
  channel_id: z.string().nullable(),
  ref_type: z.string().nullable(),
  ref_id: z.string().nullable(),
  actor: z.string(),
  note: z.string(),
  created_at: z.string(),
});
export const stockMovementListSchema = z.object({
  items: z.array(stockMovementSchema),
  total: z.number(),
});

/** A list item with its cover's public URL (added server-side from `MEDIA_BASE_URL`). */
export type ProductListItem = z.infer<typeof productListItemSchema> & { cover_url: string | null };
export type ProductList = { items: ProductListItem[]; total: number };
export type Variant = z.infer<typeof variantSchema>;
export type ApiProduct = z.infer<typeof apiProductSchema>;
/** A media item with its public URL (added server-side from `MEDIA_BASE_URL`). */
export type ProductMedia = z.infer<typeof mediaSchema> & { url: string };
export type Product = Omit<ApiProduct, "media"> & { media: ProductMedia[] };
export type StockLevel = z.infer<typeof stockLevelSchema>;
export type StockMovement = z.infer<typeof stockMovementSchema>;
export type StockMovementList = z.infer<typeof stockMovementListSchema>;

export type ProductListParams = {
  page: number;
  page_size: number;
  search?: string;
  status?: ProductStatus;
  category_id?: string;
};
export type MovementListParams = { page: number; page_size: number; variant_id?: string };
export type AdjustableType = "receive" | "return" | "adjust";
export type AdjustStockBody = {
  variant_id: string;
  type: AdjustableType;
  qty: number;
  note?: string;
};

/** One variant as the API takes it (create and PUT variants). */
export type VariantBody = {
  id?: string;
  sku: string;
  options: Record<string, string>;
  price: number;
  compare_at_price: number | null;
  weight_grams: number;
  track_stock: boolean;
  initial_stock?: number;
};
export type CreateProductBody = {
  name: string;
  description: string;
  category_id: string | null;
  platform_category_id: string | null;
  status: "draft" | "active";
  variants: VariantBody[];
};
export type ProductPatch = Partial<Omit<CreateProductBody, "variants">>;

// ---- Form ----------------------------------------------------------------

/** The category select's "Tanpa kategori" value (Radix Select can't hold an empty string). */
export const NO_CATEGORY = "none";

const variantFormSchema = z.object({
  id: z.string().optional(),
  sku: z.string().trim().min(1, "SKU wajib diisi").max(64, "Maksimal 64 karakter"),
  /** Values by option position (`option_names[j]` → `option_values[j]`), so renaming an option keeps them. */
  option_values: z.array(z.string()),
  price: rupiahField,
  compare_at_price: optionalRupiahField,
  weight_grams: intField({ min: 1, max: 1_000_000, message: "Berat minimal 1 gram" }),
  track_stock: z.boolean(),
  initial_stock: z
    .string()
    .transform((v) => (v.trim() === "" ? "0" : v))
    .pipe(intField({ min: 0, message: "Stok awal tidak valid" })),
});

/** The product page's form: typed text in, API numbers out. */
export const productFormSchema = z
  .object({
    name: z.string().trim().min(1, "Nama produk wajib diisi").max(150, "Maksimal 150 karakter"),
    description: z.string().max(5000, "Maksimal 5000 karakter"),
    category_id: z
      .string()
      .nullable()
      .transform((v) => (!v || v === NO_CATEGORY ? null : v)),
    platform_category_id: z
      .string()
      .nullish()
      .transform((v) => (!v || v === NO_CATEGORY ? null : v)),
    status: z.enum(["draft", "active"]),
    option_names: z
      .array(z.string().trim().min(1, "Nama opsi wajib diisi").max(30, "Maksimal 30 karakter"))
      .max(2, "Maksimal 2 jenis opsi"),
    variants: z
      .array(variantFormSchema)
      .min(1, "Minimal satu varian")
      .max(100, "Maksimal 100 varian"),
  })
  .superRefine((values, ctx) => {
    const seen = new Set<string>();
    values.variants.forEach((v, i) => {
      const sku = v.sku.toUpperCase();
      if (seen.has(sku)) {
        ctx.addIssue({
          code: "custom",
          message: "SKU tidak boleh sama",
          path: ["variants", i, "sku"],
        });
      }
      seen.add(sku);
      if (v.compare_at_price !== null && v.compare_at_price <= v.price) {
        ctx.addIssue({
          code: "custom",
          message: "Harga coret harus lebih besar dari harga",
          path: ["variants", i, "compare_at_price"],
        });
      }
      values.option_names.forEach((name, j) => {
        if (!v.option_values[j]?.trim()) {
          ctx.addIssue({
            code: "custom",
            message: `Isi nilai ${name}`,
            path: ["variants", i, "option_values", j],
          });
        }
      });
    });
  });

export type ProductFormInput = z.input<typeof productFormSchema>;
export type ProductFormValues = z.output<typeof productFormSchema>;

/**
 * The API body of one form row: only the current option names' values, and an initial stock
 * only for a new row (an existing variant's stock changes through stock adjustments).
 */
export function toVariantBody(
  row: ProductFormValues["variants"][number],
  optionNames: string[]
): VariantBody {
  const options = Object.fromEntries(
    optionNames.map((name, j) => [name.trim(), row.option_values[j]?.trim() ?? ""])
  );
  const { id, initial_stock, option_values: _values, ...rest } = row;
  return id ? { ...rest, id, options } : { ...rest, options, initial_stock };
}

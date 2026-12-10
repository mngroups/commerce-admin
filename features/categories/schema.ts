import { z } from "zod";

import { intField } from "@/lib/form-fields";

/** GET /v1/catalog/categories, one item. */
export const categorySchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  position: z.number(),
});
export const categoryListSchema = z.object({ items: z.array(categorySchema) });

export type Category = z.infer<typeof categorySchema>;
export type CategoryBody = { name: string; position: number };

export const categoryFormSchema = z.object({
  name: z.string().trim().min(1, "Nama kategori wajib diisi").max(80, "Maksimal 80 karakter"),
  position: intField({ min: 0, max: 9999, message: "Urutan 0–9999" }),
});
export type CategoryFormInput = z.input<typeof categoryFormSchema>;

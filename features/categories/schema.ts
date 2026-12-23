import { z } from "zod";

/** GET /v1/catalog/categories, one item. */
export const categorySchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  position: z.number(),
});
export const categoryListSchema = z.object({ items: z.array(categorySchema) });

export type Category = z.infer<typeof categorySchema>;
/** `position` is left out on a rename so it never undoes a drag made meanwhile. */
export type CategoryBody = { name: string; position?: number };

export const categoryFormSchema = z.object({
  name: z.string().trim().min(1, "Nama kategori wajib diisi").max(80, "Maksimal 80 karakter"),
});
export type CategoryFormInput = z.input<typeof categoryFormSchema>;

/** Position first, then name: the order the API and the storefront list them in. */
export function byPosition(a: Category, b: Category): number {
  return a.position - b.position || a.name.localeCompare(b.name, "id");
}

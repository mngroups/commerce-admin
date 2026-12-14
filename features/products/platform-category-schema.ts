import { z } from "zod";

/** GET /v1/platform-categories item: the mall taxonomy (parents have `parent_id: null`). */
export const platformCategorySchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  parent_id: z.string().nullable(),
});
export const platformCategoryListSchema = z.array(platformCategorySchema);
export type PlatformCategory = z.infer<typeof platformCategorySchema>;

/**
 * Select options for the mall taxonomy: each child as "Parent › Child"; a parent without
 * children is an option itself (the select has no option groups).
 */
export function platformCategoryOptions(rows: PlatformCategory[]) {
  const parents = rows.filter((r) => r.parent_id === null);
  return parents.flatMap((p) => {
    const children = rows.filter((r) => r.parent_id === p.id);
    return children.length === 0
      ? [{ value: p.id, label: p.name }]
      : children.map((c) => ({ value: c.id, label: `${p.name} › ${c.name}` }));
  });
}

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

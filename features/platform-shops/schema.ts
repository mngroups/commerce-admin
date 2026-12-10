import { z } from "zod";

import { domainField, shopSettingsSchema } from "@/features/shop/schema";

/** GET /v1/platform/shops item: the same shape as a shop's settings. */
export const platformShopSchema = shopSettingsSchema;
export const platformShopListSchema = z.object({
  items: z.array(platformShopSchema),
  total: z.number(),
});
export type PlatformShop = z.infer<typeof platformShopSchema>;
export type PlatformShopList = z.infer<typeof platformShopListSchema>;
export type PlatformShopListParams = { page: number; page_size: number };
export type CreateShopBody = { id: string; slug: string; name: string; domain?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
/** The API's slug rule (no leading, trailing or double "-"), held to 3–40 characters. */
const SLUG = /^(?=.{3,40}$)[a-z0-9](?:-?[a-z0-9])*$/;

export const createShopFormSchema = z
  .object({
    id: z.string().trim().regex(UUID, "ID organisasi harus UUID"),
    slug: z.string().trim().regex(SLUG, "Slug 3–40 huruf kecil, angka, dan tanda -"),
    name: z.string().trim().min(1, "Nama toko wajib diisi").max(120, "Maksimal 120 karakter"),
    domain: domainField,
  })
  .transform(({ domain, ...rest }): CreateShopBody => ({ ...rest, ...(domain && { domain }) }));
export type CreateShopFormInput = z.input<typeof createShopFormSchema>;

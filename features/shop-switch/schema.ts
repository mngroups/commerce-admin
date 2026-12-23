import { z } from "zod";

/** One shop the signed-in member may manage (GET /v1/shop/mine item). */
export const myShopSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  /** The shop's own logo from Tampilan toko; null when it has none. */
  logo_url: z.string().nullable(),
});
export type MyShop = z.infer<typeof myShopSchema>;

/** GET /v1/shop/mine: the shops of the active org the member can open. */
export const myShopsSchema = z.object({
  items: z.array(myShopSchema),
  /** True for a member who reaches every shop of the org (partner staff). */
  org_wide: z.boolean(),
});
export type MyShops = z.infer<typeof myShopsSchema>;

/** What the protected layout needs: the shop being managed and the ones to switch to. */
export type ActiveShop = { shop: MyShop | null; shops: MyShop[]; orgWide: boolean };

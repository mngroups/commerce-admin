import { z } from "zod";

import { PLAN_CODES, type PlanCode } from "@/features/plan/schema";
import { domainField, shopSettingsSchema } from "@/features/shop/schema";

/** GET /v1/platform/shops item: the same shape as a shop's settings. */
export const platformShopSchema = shopSettingsSchema;
/** GET /v1/platform/shops/{id} and PUT .../status: the item, plus what deciding a delete needs. */
export const platformShopDetailSchema = platformShopSchema.extend({
  has_transactions: z.boolean(),
  /** The showcase shop, which is never deleted. */
  is_demo: z.boolean().default(false),
});
export const platformShopListSchema = z.object({
  items: z.array(platformShopSchema),
  total: z.number(),
});
export type PlatformShopListItem = z.infer<typeof platformShopSchema>;
export type PlatformShop = z.infer<typeof platformShopDetailSchema>;
/** DELETE /v1/platform/shops/{id}; `domain` is the shop's own one, still to be removed by hand. */
export const deletedShopSchema = z.object({
  deleted: z.literal(true),
  removed_members: z.number(),
  domain: z.string().nullable(),
});
export type DeletedShop = z.infer<typeof deletedShopSchema>;
export type PlatformShopList = z.infer<typeof platformShopListSchema>;
export type PlatformShopListParams = { page: number; page_size: number; org_id?: string };
/** POST /v1/platform/shops: the shop, plus the owner's one-time password when the account is new. */
export const createdShopSchema = platformShopSchema.extend({
  owner_temporary_password: z.string().optional(),
});
export type CreatedShop = z.infer<typeof createdShopSchema>;
/** GET /v1/platform/orgs: the organizations a new shop can belong to. */
export const platformOrgListSchema = z.object({
  items: z.array(z.object({ id: z.string(), name: z.string(), slug: z.string() })),
});
export type PlatformOrg = z.infer<typeof platformOrgListSchema>["items"][number];
export type CreateShopBody = {
  org_id: string;
  plan_code: PlanCode;
  slug: string;
  name: string;
  domain?: string;
  owner_email?: string;
  owner_name?: string;
};

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
/** The API's slug rule (no leading, trailing or double "-"), held to 3–40 characters. */
const SLUG = /^(?=.{3,40}$)[a-z0-9](?:-?[a-z0-9])*$/;

export const createShopFormSchema = z
  .object({
    org_id: z.string().trim().regex(UUID, "ID organisasi harus UUID"),
    slug: z.string().trim().regex(SLUG, "Slug 3–40 huruf kecil, angka, dan tanda -"),
    name: z.string().trim().min(1, "Nama toko wajib diisi").max(120, "Maksimal 120 karakter"),
    domain: domainField,
    // Empty until the plans on sale are read: the form never offers a plan from memory.
    plan_code: z.string().pipe(z.enum(PLAN_CODES, { error: "Pilih paket" })),
    owner_email: z.union([
      z.literal(""),
      z.string().trim().max(254).pipe(z.email("Email tidak valid")),
    ]),
    owner_name: z.string().trim().max(100, "Maksimal 100 karakter"),
  })
  .refine((v) => !v.owner_email || v.owner_name, {
    message: "Nama pemilik wajib diisi jika email diisi",
    path: ["owner_name"],
  })
  .transform(
    ({ domain, owner_email, owner_name, ...rest }): CreateShopBody => ({
      ...rest,
      ...(domain && { domain }),
      ...(owner_email && { owner_email, owner_name }),
    })
  );
export type CreateShopFormInput = z.input<typeof createShopFormSchema>;

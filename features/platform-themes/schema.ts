import { z } from "zod";

import { themeOptionSchema } from "@/features/storefront/schema";

/** What a theme looks like at a glance. */
const themeLookSchema = themeOptionSchema.pick({
  name: true,
  description: true,
  brand_color: true,
  palette: true,
});

const shopRefSchema = z.object({ id: z.string(), name: z.string(), slug: z.string() });

/** GET /v1/platform/themes item. */
export const platformThemeSchema = z.object({
  id: z.string(),
  version: z.number(),
  imported_by: z.string(),
  imported_at: z.string(),
  /** Null when the stored manifest no longer fits the format; stores then show Segar. */
  look: themeLookSchema.nullable(),
  grants: z.number(),
  live_shops: z.number(),
});
export type PlatformTheme = z.infer<typeof platformThemeSchema>;
export const platformThemeListSchema = z.object({ items: z.array(platformThemeSchema) });

/** GET /v1/platform/themes/:id, and what giving or taking access answers. */
export const platformThemeDetailSchema = platformThemeSchema.extend({
  versions: z.array(
    z.object({ version: z.number(), imported_by: z.string(), imported_at: z.string() })
  ),
  shops: z.array(
    shopRefSchema.extend({
      /** Null when access was taken away while the shop still uses the theme. */
      granted_by: z.string().nullable(),
      granted_at: z.string().nullable(),
      live: z.boolean(),
      in_draft: z.boolean(),
    })
  ),
});
export type PlatformThemeDetail = z.infer<typeof platformThemeDetailSchema>;
export type ThemeAccess = PlatformThemeDetail["shops"][number];

/** POST /v1/platform/themes/check: what saving a manifest would do. */
export const themeCheckSchema = z.object({
  theme: themeLookSchema.extend({ id: z.string() }).nullable(),
  issues: z.array(z.object({ path: z.string(), message: z.string() })),
  base_version: z.number(),
  live_shops: z.array(shopRefSchema),
});
export type ThemeCheck = z.infer<typeof themeCheckSchema>;

/** POST /v1/platform/themes. */
export const savedThemeSchema = z.object({
  id: z.string(),
  version: z.number(),
  refreshed: z.number(),
});
export type SaveThemeBody = { manifest: unknown; base_version: number };

/** What to preview: a stored theme, or a manifest that is not stored yet. */
export type PreviewSource = { theme_id: string } | { manifest: unknown };

/** A shop an operator can preview on or give a theme to. */
export type ThemeShop = {
  id: string;
  name: string;
  slug: string;
  suspended: boolean;
  /** Null when the storefront host isn't configured. */
  preview_origin: string | null;
};

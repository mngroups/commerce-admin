import { type SectionType, STOREFRONT_PRESETS, storefrontConfigSchema } from "@mono/commerce";
import { z } from "zod";

/** One theme the shop may see, with what its card draws. */
export const themeOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  brand_color: z.string(),
  palette: z.object({
    background: z.string(),
    card: z.string(),
    text: z.string(),
    muted: z.string(),
    line: z.string(),
    tint: z.string(),
    accent: z.string(),
    on_accent: z.string(),
  }),
  /** Cannot be picked: outside the plan and not in use. */
  locked: z.boolean(),
  /** Outside the plan, also while the shop may still use it. */
  outside_plan: z.boolean(),
  /** The cheapest plan with this theme; null when none has it or the plan already does. */
  unlocked_by: z.string().nullable(),
  /** Made for this shop. */
  custom: z.boolean(),
});
export type ThemeOption = z.infer<typeof themeOptionSchema>;

/** GET /v1/storefront/config (and what saving or publishing answers). */
export const sellerViewSchema = z.object({
  draft: storefrontConfigSchema,
  published: storefrontConfigSchema.nullable(),
  published_at: z.string().nullable(),
  allowed_presets: z.array(z.enum(STOREFRONT_PRESETS)),
  all_presets: z.array(z.enum(STOREFRONT_PRESETS)),
  themes: z.array(themeOptionSchema),
  custom_domain_allowed: z.boolean(),
  is_demo: z.boolean(),
});
export type SellerView = z.infer<typeof sellerViewSchema>;

/** POST /v1/storefront/preview-token. */
export const previewTokenSchema = z.object({ token: z.string(), expires_at: z.string() });
export type PreviewToken = z.infer<typeof previewTokenSchema>;

/** Everything the "Tampilan toko" page loads at once. */
export type StorefrontPageData = {
  view: SellerView;
  /** Media key → public URL, for the images the draft already uses. */
  media: Record<string, string>;
  /** Null when the storefront host isn't configured (no preview, no "Lihat toko"). */
  store: { preview_origin: string; public_url: string } | null;
  custom_domain: string | null;
};

/** The same names the storefront's showcase panel uses. */
export const SECTION_LABELS: Record<SectionType, string> = {
  hero: "Banner utama",
  featured_products: "Produk pilihan",
  new_arrivals: "Produk terbaru",
  featured_categories: "Kategori",
  promo_banner: "Banner promo",
  testimonials: "Testimoni",
  usp: "Keunggulan",
  about: "Tentang",
  contact: "Kontak",
};

export const MODEL_LABELS: Record<string, string> = {
  theme: "Bawaan tema",
  full_bleed: "Gambar penuh",
  split: "Gambar samping",
  minimal: "Teks saja",
  grid: "Grid",
  carousel: "Geser",
  list: "Daftar",
  chips: "Chip",
  wide: "Lebar",
  cards: "Kartu",
  quote: "Kutipan",
  icons: "Ikon",
  text: "Teks",
  whatsapp_card: "Kartu WhatsApp",
};

export const MODE_LABELS = {
  light: "Terang",
  dark: "Gelap",
  system: "Ikuti perangkat",
} as const;

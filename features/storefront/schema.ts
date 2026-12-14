import {
  type SectionType,
  STOREFRONT_PRESETS,
  type StorefrontPreset,
  storefrontConfigSchema,
} from "@mono/commerce";
import { z } from "zod";

/** GET /v1/storefront/config (and what saving or publishing answers). */
export const sellerViewSchema = z.object({
  draft: storefrontConfigSchema,
  published: storefrontConfigSchema.nullable(),
  published_at: z.string().nullable(),
  allowed_presets: z.array(z.enum(STOREFRONT_PRESETS)),
  all_presets: z.array(z.enum(STOREFRONT_PRESETS)),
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

export const PRESET_LABELS: Record<StorefrontPreset, string> = {
  segar: "Segar",
  elegan: "Elegan",
  hangat: "Hangat",
  minimal: "Minimal",
};

export const MODE_LABELS = {
  light: "Terang",
  dark: "Gelap",
  system: "Ikuti perangkat",
} as const;

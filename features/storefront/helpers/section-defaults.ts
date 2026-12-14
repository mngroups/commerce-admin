import { SECTION_MODELS, type SectionType, type StorefrontSection } from "@mono/commerce";

/** Starter content per type. Some starters are incomplete on purpose (no picks, no image). */
const CONTENT: Record<SectionType, Record<string, unknown>> = {
  hero: { title: "Selamat datang" },
  featured_products: { title: "Produk pilihan", product_ids: [] },
  new_arrivals: { title: "Produk terbaru", limit: 8 },
  featured_categories: { title: "Kategori", category_ids: [] },
  promo_banner: {},
  testimonials: { items: [] },
  usp: { items: [] },
  about: { title: "Tentang kami", text: "" },
  contact: { title: "Hubungi kami" },
};

/**
 * A new homepage section of `type`. Its id is the dashed type (like the default config's
 * `new-arrivals`), numbered when taken. Hero starts on `minimal`, the only model without an image.
 * The result may not pass the schema yet; the editor's validate() catches that before a save.
 */
export function newSection(type: SectionType, takenIds: string[]): StorefrontSection {
  const base = type.replaceAll("_", "-");
  let id = base;
  for (let n = 2; takenIds.includes(id); n++) id = `${base}-${n}`;
  const model = type === "hero" ? "minimal" : SECTION_MODELS[type][0];
  return {
    id,
    type,
    model,
    visible: true,
    content: structuredClone(CONTENT[type]),
  } as StorefrontSection;
}

import {
  defaultStorefrontConfig,
  type SectionType,
  type StorefrontConfig,
  type StorefrontSection,
} from "@mono/commerce";

/** One starter section of every type, in homepage order: what a new shop begins with. */
export const starters = (): StorefrontSection[] =>
  defaultStorefrontConfig("Selamat datang").home.sections;

/**
 * A new homepage section of `type`, on the theme's own layout where there is one. Its id is the
 * dashed type, numbered when taken.
 */
export function newSection(type: SectionType, takenIds: string[]): StorefrontSection {
  const starter = starters().find((s) => s.type === type) as StorefrontSection;
  let { id } = starter;
  for (let n = 2; takenIds.includes(id); n++) id = `${starter.id}-${n}`;
  return { ...starter, id };
}

/**
 * The section has nothing of the shop's own yet: the preview shows a sample and buyers do not see
 * it. The same rule as the storefront's `renderSection`.
 */
export function isUnfilled(s: StorefrontSection, { footer }: StorefrontConfig): boolean {
  switch (s.type) {
    case "featured_products":
      return s.content.product_ids.length === 0;
    case "featured_categories":
      return s.content.category_ids.length === 0;
    case "testimonials":
    case "usp":
      return s.content.items.length === 0;
    case "promo_banner":
      return !s.content.image_key && !s.content.title && !s.content.text;
    case "about":
      return !s.content.text && !s.content.image_key;
    case "contact":
      return !footer.socials.whatsapp;
    default:
      return false;
  }
}

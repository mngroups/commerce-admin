import {
  BUILTIN_THEMES,
  defaultStorefrontConfig,
  STOREFRONT_PRESETS,
  type StorefrontConfig,
} from "@mono/commerce";

import type { SellerView, ThemeOption } from "@/features/storefront/schema";

export const HERO_KEY = "uploads/11111111-1111-4111-8111-111111111111/hero.png";
export const LOGO_KEY = "uploads/22222222-2222-4222-8222-222222222222/logo.png";

/** A two-section draft with a split hero image and a logo, so media URLs have something to map. */
export const DRAFT: StorefrontConfig = (() => {
  const c = defaultStorefrontConfig("Toko 1");
  c.brand.logo_key = LOGO_KEY;
  c.home.sections = [
    {
      id: "hero",
      type: "hero",
      model: "split",
      visible: true,
      content: { title: "Halo", image_key: HERO_KEY },
    },
    {
      id: "new-arrivals",
      type: "new_arrivals",
      model: "grid",
      visible: true,
      content: { title: "Produk terbaru", limit: 8 },
    },
  ];
  return c;
})();

/** The built-in themes as the API lists them for a plan that only unlocks Segar. */
export const THEMES: ThemeOption[] = STOREFRONT_PRESETS.map((id) => {
  const { name, description, brand_color, tokens } = BUILTIN_THEMES[id];
  const locked = id !== "segar";
  return {
    id,
    name,
    description,
    brand_color,
    palette: tokens.light,
    locked,
    outside_plan: locked,
    unlocked_by: locked ? "Omza Tumbuh" : null,
    custom: false,
  };
});

export const VIEW: SellerView = {
  draft: DRAFT,
  published: null,
  published_at: null,
  allowed_presets: ["segar"],
  all_presets: ["segar", "elegan", "hangat", "minimal"],
  themes: THEMES,
  custom_domain_allowed: false,
  is_demo: false,
};

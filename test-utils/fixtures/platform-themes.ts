import { BUILTIN_THEMES } from "@mono/commerce";

import type {
  PlatformTheme,
  PlatformThemeDetail,
  ThemeCheck,
  ThemeShop,
} from "@/features/platform-themes/schema";

const { tokens } = BUILTIN_THEMES.elegan;

/** A manifest as an operator's file holds it. */
export const MANIFEST = {
  ...BUILTIN_THEMES.elegan,
  id: "toko-ani",
  name: "Toko Ani",
  description: "Biru laut dengan foto melengkung",
};

const LOOK = {
  name: "Toko Ani",
  description: "Biru laut dengan foto melengkung",
  brand_color: "#0e5a7a",
  palette: tokens.light,
};

export const PLATFORM_THEME: PlatformTheme = {
  id: "toko-ani",
  version: 2,
  imported_by: "Operator MN",
  imported_at: "2026-12-16T03:00:00Z",
  look: LOOK,
  grants: 1,
  live_shops: 1,
};

export const THEME_DETAIL: PlatformThemeDetail = {
  ...PLATFORM_THEME,
  versions: [
    { version: 2, imported_by: "Operator MN", imported_at: "2026-12-16T03:00:00Z" },
    { version: 1, imported_by: "theme:import", imported_at: "2026-12-15T03:00:00Z" },
  ],
  shops: [
    {
      id: "s1",
      name: "Toko Contoh",
      slug: "toko-contoh",
      granted_by: "Operator MN",
      granted_at: "2026-12-15T04:00:00Z",
      live: true,
      in_draft: true,
    },
  ],
};

export const CHECK: ThemeCheck = {
  theme: { id: "toko-ani", ...LOOK },
  issues: [],
  base_version: 0,
  live_shops: [],
};

export const THEME_SHOPS: ThemeShop[] = [
  {
    id: "s1",
    name: "Toko Contoh",
    slug: "toko-contoh",
    suspended: false,
    preview_origin: "https://toko-contoh.omza.test",
  },
  {
    id: "s2",
    name: "Toko Budi",
    slug: "toko-budi",
    suspended: true,
    preview_origin: "https://toko-budi.omza.test",
  },
];

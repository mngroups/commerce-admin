/** The Pengaturan overview: one row per topic, each opening its own sub-page. */
export const SETTINGS_HREF = "/pengaturan";

/** One sub-page per settings topic. Every one needs `shop.settings:manage`, like the overview. */
export const SETTINGS_PAGES = {
  profile: "/pengaturan/toko",
  payment: "/pengaturan/pembayaran",
  shipping: "/pengaturan/pengiriman",
  marketing: "/pengaturan/pemasaran",
  info: "/pengaturan/info-toko",
} as const;

export const SETTINGS_PAGE_HREFS: readonly string[] = Object.values(SETTINGS_PAGES);

import type { Analytics } from "@/features/analytics/schema";

/** A Tumbuh shop's 7 days, shaped like GET /v1/analytics. */
export const ANALYTICS: Analytics = {
  range: 7,
  timezone: "Asia/Jakarta",
  advanced: true,
  // Before the range's first day (2026-12-15): the whole range is tracked.
  tracking_since: "2026-12-01",
  totals: {
    visitors: { value: 120, previous: 100 },
    sessions: { value: 200, previous: 0 },
    page_views: { value: 640, previous: 800 },
    orders: { value: 10, previous: 8 },
    revenue: { value: 1_500_000, previous: 1_000_000 },
    conversion_rate: { value: 0.05, previous: 0.04 },
  },
  funnel: { sessions: 200, product_views: 100, add_to_cart: 40, checkout: 20, paid: 10 },
  daily: Array.from({ length: 7 }, (_, i) => ({
    date: `2026-12-${String(15 + i).padStart(2, "0")}`,
    visitors: 10 + i,
    page_views: 50 + i,
    orders: i % 2,
    revenue: (i % 2) * 150_000,
  })),
  devices: [
    { device: "mobile", visitors: 90 },
    { device: "desktop", visitors: 30 },
  ],
  sources: [
    { source: "instagram", visitors: 70, sessions: 110 },
    { source: "direct", visitors: 50, sessions: 90 },
  ],
  products: [{ product_id: "p1", name: "Kaos Polos", views: 80, add_to_cart: 12 }],
  ai_crawls: {
    locked: false,
    total: 30,
    by_operator: [
      { operator: "openai", hits: 20 },
      { operator: "perplexity", hits: 10 },
    ],
    by_day: [
      { day: "2026-12-15", hits: 10 },
      { day: "2026-12-16", hits: 20 },
    ],
    by_page_kind: [
      { page_kind: "product", hits: 24 },
      { page_kind: "home", hits: 6 },
    ],
  },
};

/** The same shop on Mulai: no sources, no products. */
export const BASIC: Analytics = {
  ...ANALYTICS,
  range: 30,
  advanced: false,
  sources: null,
  products: null,
  ai_crawls: { locked: true, total: 0, by_operator: [], by_day: [], by_page_kind: [] },
};

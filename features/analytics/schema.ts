import { z } from "zod";

/** The periods GET /v1/analytics takes; 90 needs the plan limit `analytics_advanced`. */
export const ANALYTICS_RANGES = [7, 30, 90] as const;
export type AnalyticsRange = (typeof ANALYTICS_RANGES)[number];
export const DEFAULT_RANGE: AnalyticsRange = 30;
/** The range a plan without `analytics_advanced` may not open. */
export const ADVANCED_RANGE: AnalyticsRange = 90;

const metricSchema = z.object({ value: z.number(), previous: z.number() });

/** GET /v1/analytics?range=7|30|90 (docs: growth stage 2 "API: GET /v1/analytics"). */
export const analyticsSchema = z.object({
  range: z.number(),
  timezone: z.string(),
  advanced: z.boolean(),
  /** The day (YYYY-MM-DD, shop's zone) visits began to be recorded; null before the first one. */
  tracking_since: z.string().nullable(),
  totals: z.object({
    visitors: metricSchema,
    sessions: metricSchema,
    page_views: metricSchema,
    orders: metricSchema,
    revenue: metricSchema,
    /** orders / sessions, a fraction 0..1. */
    conversion_rate: metricSchema,
  }),
  funnel: z.object({
    sessions: z.number(),
    product_views: z.number(),
    add_to_cart: z.number(),
    checkout: z.number(),
    paid: z.number(),
  }),
  /** One row per day in the shop's zone, zero-filled, oldest first. */
  daily: z.array(
    z.object({
      date: z.string(),
      visitors: z.number(),
      page_views: z.number(),
      orders: z.number(),
      revenue: z.number(),
    })
  ),
  devices: z.array(z.object({ device: z.string(), visitors: z.number() })),
  /** Null unless `advanced`; sorted by visitors, most first. */
  sources: z
    .array(z.object({ source: z.string(), visitors: z.number(), sessions: z.number() }))
    .nullable(),
  /** Null unless `advanced`; top 20 by views. */
  products: z
    .array(
      z.object({
        product_id: z.string(),
        name: z.string(),
        views: z.number(),
        add_to_cart: z.number(),
      })
    )
    .nullable(),
  /** AI crawler reads of the shop (by user agent); `locked` without ai_visibility, then all 0. */
  ai_crawls: z.object({
    locked: z.boolean(),
    total: z.number(),
    by_operator: z.array(z.object({ operator: z.string(), hits: z.number() })),
    by_day: z.array(z.object({ day: z.string(), hits: z.number() })),
    by_page_kind: z.array(z.object({ page_kind: z.string(), hits: z.number() })),
  }),
});

export type Analytics = z.infer<typeof analyticsSchema>;
export type AnalyticsMetric = z.infer<typeof metricSchema>;

/** A `range` query value, or null when it is not one the API takes. */
export function parseRange(value: string | null | undefined): AnalyticsRange | null {
  const n = Number(value);
  return (ANALYTICS_RANGES as readonly number[]).includes(n) ? (n as AnalyticsRange) : null;
}

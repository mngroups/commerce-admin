import { z } from "zod";

import { SHOP_TIMEZONES } from "@/lib/timezone";

const adCounts = {
  sessions: z.number(),
  add_to_cart: z.number(),
  paid_orders: z.number(),
  /** Rupiah, from own-store orders paid in the range. */
  revenue: z.number(),
};

/** `GET /v1/analytics/ads` (`ads_report`): sales per campaign and ad, best first. */
const adCost = {
  /** Meta spend in rupiah over the cost window; null when `cost` is null. */
  spend: z.number().nullable(),
  /** Revenue over spend, 2 decimals; null without spend or cost. */
  roas: z.number().nullable(),
};

export const adsReportSchema = z.object({
  range: z.number(),
  timezone: z.enum(SHOP_TIMEZONES),
  /** ISO time of the first order that carried an ad click; null before any. */
  tracking_since: z.string().nullable(),
  /** Meta cost coverage; null when not allowed, not connected, not IDR or never synced. */
  cost: z
    .object({
      ad_account_id: z.string(),
      /** `YYYY-MM-DD`: the first day we hold spend for. */
      spend_since: z.string(),
      fetched_at: z.string().nullable(),
      /** The token expired: the last known cost stays until the seller reconnects. */
      needs_reconnect: z.boolean(),
    })
    .nullable(),
  campaigns: z.array(
    z.object({
      key: z.string(),
      campaign_id: z.string().nullable(),
      name: z.string().nullable(),
      /** The newest raw `utm_source` seen for the campaign. */
      source: z.string().nullable(),
      ...adCounts,
      ...adCost,
      ads_manager_url: z.string().nullable(),
      ads: z.array(
        z.object({
          key: z.string(),
          ad_id: z.string().nullable(),
          name: z.string().nullable(),
          ...adCounts,
          ...adCost,
          ads_manager_url: z.string().nullable(),
        })
      ),
    })
  ),
});

export type AdsReport = z.infer<typeof adsReportSchema>;
export type AdsCampaign = AdsReport["campaigns"][number];
export type AdsAd = AdsCampaign["ads"][number];

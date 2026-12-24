import type { AdsReport } from "@/features/ads/schema";

/** A Tumbuh shop's 30 days, shaped like GET /v1/analytics/ads. */
export const ADS_REPORT: AdsReport = {
  range: 30,
  timezone: "Asia/Jakarta",
  tracking_since: "2026-12-10T20:00:00.000Z",
  cost: null,
  campaigns: [
    {
      key: "c-1",
      campaign_id: "c-1",
      name: "Promo Desember",
      source: "facebook",
      sessions: 120,
      add_to_cart: 30,
      paid_orders: 8,
      revenue: 1500000,
      spend: null,
      roas: null,
      ads_manager_url:
        "https://adsmanager.facebook.com/adsmanager/manage/campaigns?selected_campaign_ids=c-1",
      ads: [
        {
          key: "a-1",
          ad_id: "a-1",
          name: "Video Kaos",
          sessions: 80,
          add_to_cart: 20,
          paid_orders: 6,
          revenue: 1200000,
          spend: null,
          roas: null,
          ads_manager_url:
            "https://adsmanager.facebook.com/adsmanager/manage/ads?selected_ad_ids=a-1",
        },
        {
          key: "a-2",
          ad_id: null,
          name: null,
          sessions: 40,
          add_to_cart: 10,
          paid_orders: 2,
          revenue: 300000,
          spend: null,
          roas: null,
          ads_manager_url: null,
        },
      ],
    },
    {
      key: "none",
      campaign_id: null,
      name: null,
      source: null,
      sessions: 5,
      add_to_cart: 1,
      paid_orders: 0,
      revenue: 0,
      spend: null,
      roas: null,
      ads_manager_url: null,
      ads: [],
    },
  ],
};

/** The same report once Meta is connected: cost covers the range and every row has spend. */
export const ADS_REPORT_WITH_COST: AdsReport = {
  ...ADS_REPORT,
  cost: {
    ad_account_id: "act_1",
    spend_since: "2026-12-15",
    fetched_at: "2026-12-24T03:00:00.000Z",
    needs_reconnect: false,
  },
  campaigns: [
    {
      ...ADS_REPORT.campaigns[0],
      spend: 500000,
      roas: 3,
      ads: [
        { ...ADS_REPORT.campaigns[0].ads[0], spend: 400000, roas: 3.0 },
        { ...ADS_REPORT.campaigns[0].ads[1], spend: 100000, roas: 3.0 },
      ],
    },
    { ...ADS_REPORT.campaigns[1], spend: 0, roas: null },
  ],
};

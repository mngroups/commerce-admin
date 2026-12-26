import type {
  CourierRate,
  ShippingAccount,
  ShippingSettings,
  ShopMarketing,
  ShopSettings,
} from "@/features/shop/schema";

export const SETTINGS: ShopSettings = {
  id: "s1",
  org_id: "org-1",
  slug: "toko-contoh",
  name: "Toko Contoh",
  domain: "toko.contoh.id",
  status: "active",
  suspended_reason: null,
  suspended_at: null,
  order_expiry_hours: 24,
  bank_transfer: { bank: "BCA", account_number: "1234567890", account_name: "PT Contoh" },
  flat_shipping_cost: 15000,
  storefront_revalidate_url: "https://toko.contoh.id/api/revalidate",
  has_revalidate_secret: true,
  timezone: "Asia/Jakarta",
  billing_email: null,
  is_sandbox: false,
  in_trial: false,
  orders_frozen: null,
  created_at: "2026-12-01T00:00:00Z",
};

/** GET /v1/platform/shops/{id}: a shop that has not sold anything yet. */
export const PLATFORM_SHOP = { ...SETTINGS, has_transactions: false, is_demo: false };

export const PAYMENT_ACCOUNT = {
  provider: "xendit" as const,
  status: "active" as const,
  connected_at: "2026-12-11T02:00:00.000Z",
  last_webhook_at: "2026-12-11T03:30:00.000Z",
  webhook_url: "https://api.toko.test/store/v1/payments/webhook/xendit/acc-1",
  client_key: null,
};

export const SHIPPING_ACCOUNT: ShippingAccount = {
  mode: "live",
  couriers: ["jne", "sicepat"],
  pickup: {
    name: "Gudang Toko",
    phone: "081234567890",
    address: "Jl. Gudang 5, Makassar",
    postal_code: "90231",
  },
  connected_at: "2026-12-16T02:00:00.000Z",
  last_webhook_at: "2026-12-16T03:30:00.000Z",
  problem: null,
  cod: { enabled: false, limit: 1_000_000 },
  quota: { plan: "starter", limit: 100, used: 10, warn: false, problem: null },
  webhook: {
    url: "https://api.toko.test/store/v1/shipping/webhook/biteship/acc-1",
    header: "x-omza-webhook-secret",
    secret: "rahasia-webhook",
  },
};

export const SHIPPING_SETTINGS: ShippingSettings = {
  account: null,
  suggested_pickup: {
    name: "Toko Contoh",
    phone: "",
    address: "Jl. Contoh 1, Makassar",
    postal_code: "90111",
  },
  available_couriers: [
    { code: "jne", name: "JNE" },
    { code: "jnt", name: "J&T Express" },
    { code: "sicepat", name: "SiCepat" },
    { code: "anteraja", name: "AnterAja" },
  ],
};

export const COURIER_RATE: CourierRate = {
  courier_code: "jne",
  courier: "JNE",
  service_code: "reg",
  service: "Reguler",
  cost: 18500,
  etd_days: "1-2",
  cod: true,
};

export const MARKETING: ShopMarketing = {
  ga4_id: "G-ABC123XYZ",
  meta_pixel_id: null,
  tiktok_pixel_id: null,
  google_site_verification: null,
  bing_site_verification: null,
  meta_test_event_code: null,
  meta_capi_token_set: false,
  tiktok_events_token_set: false,
  server_events: { meta: null, tiktok: null },
  features: { server_events: false, seo_overrides: false, catalog_feed: false },
  feed_urls: null,
};

/** A Tumbuh shop with both Conversions API tokens and its catalog feeds. */
export const MARKETING_TUMBUH: ShopMarketing = {
  ...MARKETING,
  meta_pixel_id: "1234567890",
  tiktok_pixel_id: "C1A2B3C4D5E6F7G",
  meta_test_event_code: "TEST123",
  meta_capi_token_set: true,
  tiktok_events_token_set: true,
  server_events: {
    meta: { last_sent_at: "2026-12-20T02:00:00.000Z", last_error: null },
    tiktok: { last_sent_at: null, last_error: "Token tidak valid" },
  },
  features: { server_events: true, seo_overrides: true, catalog_feed: true },
  feed_urls: {
    google: "https://toko.omza.id/feeds/google.xml",
    meta: "https://toko.omza.id/feeds/meta.xml",
  },
};

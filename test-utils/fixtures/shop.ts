import type { ShopSettings } from "@/features/shop/schema";

export const SETTINGS: ShopSettings = {
  id: "s1",
  slug: "toko-contoh",
  name: "Toko Contoh",
  domain: "toko.contoh.id",
  status: "active",
  order_expiry_hours: 24,
  bank_transfer: { bank: "BCA", account_number: "1234567890", account_name: "PT Contoh" },
  flat_shipping_cost: 15000,
  storefront_revalidate_url: "https://toko.contoh.id/api/revalidate",
  has_revalidate_secret: true,
  timezone: "Asia/Jakarta",
  billing_email: null,
  created_at: "2026-12-01T00:00:00Z",
};

export const PAYMENT_ACCOUNT = {
  provider: "xendit" as const,
  status: "active" as const,
  connected_at: "2026-12-11T02:00:00.000Z",
  last_webhook_at: "2026-12-11T03:30:00.000Z",
  webhook_url: "https://api.toko.test/store/v1/payments/webhook/xendit/acc-1",
};

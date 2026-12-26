import { CHANNEL_TYPES, FREEZE_REASONS } from "@mono/commerce";
import { z } from "zod";
import { intField } from "@/lib/form-fields";
import { rupiahField } from "@/lib/money";
import { SHOP_TIMEZONES, type ShopTimezone } from "@/lib/timezone";

/** GET /v1/shop/channels, one item. */
export const channelSchema = z.object({
  id: z.string(),
  type: z.enum(CHANNEL_TYPES),
  name: z.string(),
  status: z.enum(["active", "paused"]),
  stock_buffer: z.number(),
});
export const channelListSchema = z.object({ items: z.array(channelSchema) });
export type Channel = z.infer<typeof channelSchema>;

const bankTransferSchema = z.object({
  bank: z.string(),
  account_number: z.string(),
  account_name: z.string(),
});

/** GET /v1/shop/settings; also a platform shop (GET /v1/platform/shops item). */
export const shopSettingsSchema = z.object({
  id: z.string(),
  /** The monexa-auth organization that owns the shop (one org may own several). */
  org_id: z.string(),
  slug: z.string(),
  name: z.string(),
  domain: z.string().nullable(),
  status: z.enum(["active", "suspended"]),
  /**
   * Why the shop is closed (unpaid invoice, an Omza operator, or its subscription `ended`);
   * null while active.
   */
  suspended_reason: z.enum(["overdue", "operator", "ended"]).nullable().default(null),
  suspended_at: z.string().nullable().default(null),
  order_expiry_hours: z.number(),
  bank_transfer: bankTransferSchema.nullable(),
  flat_shipping_cost: z.number(),
  storefront_revalidate_url: z.string().nullable(),
  has_revalidate_secret: z.boolean(),
  timezone: z.enum(SHOP_TIMEZONES),
  billing_email: z.string().nullable(),
  /** Mode uji: payments and shipping are simulations. Only Omza operators switch it. */
  is_sandbox: z.boolean().default(false),
  /** Masa awal: the shop has not yet graduated from buyer protection's first-orders rules. */
  in_trial: z.boolean().default(false),
  /** Null while the shop takes orders; else when and why Omza stopped them. */
  orders_frozen: z
    .object({ at: z.string(), reason: z.enum(FREEZE_REASONS) })
    .nullable()
    .default(null),
  created_at: z.string(),
});
export type ShopSettings = z.infer<typeof shopSettingsSchema>;

export type ShopSettingsPatch = Partial<{
  name: string;
  domain: string | null;
  bank_transfer: z.infer<typeof bankTransferSchema> | null;
  order_expiry_hours: number;
  flat_shipping_cost: number;
  storefront_revalidate_url: string | null;
  storefront_revalidate_secret: string | null;
  timezone: ShopTimezone;
}>;

// ── Section forms ──────────────────────────────────────────────────────────

const HOSTNAME = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

/** A typed domain, lower-cased; empty means "no domain" (`null`). */
export function normalizeDomain(input: string): string | null {
  const value = input.trim().toLowerCase();
  return value === "" ? null : value;
}

export const domainField = z
  .string()
  .transform(normalizeDomain)
  .refine((d) => d === null || HOSTNAME.test(d), "Domain tidak valid");

export const profileFormSchema = z.object({
  name: z.string().trim().min(1, "Nama toko wajib diisi").max(120, "Maksimal 120 karakter"),
  domain: domainField,
  timezone: z.enum(SHOP_TIMEZONES),
});

export const bankFormSchema = z.object({
  bank: z.string().trim().min(1, "Nama bank wajib diisi").max(40, "Maksimal 40 karakter"),
  account_number: z
    .string()
    .trim()
    .regex(/^\d{5,30}$/, "Nomor rekening 5–30 angka"),
  account_name: z
    .string()
    .trim()
    .min(1, "Nama pemilik wajib diisi")
    .max(100, "Maksimal 100 karakter"),
});

export const orderFormSchema = z.object({
  order_expiry_hours: intField({ min: 1, max: 168, message: "1–168 jam" }),
  flat_shipping_cost: rupiahField.refine((n) => n <= 100_000_000, "Maksimal Rp 100.000.000"),
});

export const storefrontFormSchema = z.object({
  storefront_revalidate_url: z
    .string()
    .trim()
    .refine((u) => u === "" || /^https:\/\/[^\s/]+\S*$/i.test(u), "Gunakan URL https")
    .transform((u) => (u === "" ? null : u)),
  secret: z.string().max(200, "Maksimal 200 karakter"),
});

export const PAYMENT_PROVIDERS = ["midtrans", "xendit"] as const;
export type PaymentProvider = (typeof PAYMENT_PROVIDERS)[number];
export const PROVIDER_NAMES: Record<PaymentProvider, string> = {
  xendit: "Xendit",
  midtrans: "Midtrans",
};

/** `GET /v1/shop/payment-account`: the shop's own gateway account, or null. Secrets never come back. */
export const paymentAccountSchema = z
  .object({
    provider: z.enum(PAYMENT_PROVIDERS),
    status: z.literal("active"),
    connected_at: z.string(),
    last_webhook_at: z.string().nullable(),
    webhook_url: z.string(),
    /** Midtrans Client Key (public): set, buyers pay in a popup on the storefront. */
    client_key: z.string().nullable().default(null),
  })
  .nullable();
export type PaymentAccount = NonNullable<z.infer<typeof paymentAccountSchema>>;

/** Online payment is off (no `PAYMENT_CREDENTIALS_KEY` on the API) or the account, if any. */
export type PaymentAccountState =
  | { available: false }
  | { available: true; account: PaymentAccount | null };

const keyField = z.string().trim().min(1, "Wajib diisi").max(200);
/** Xendit: secret key and callback token; Midtrans: server key and Signature Secret Key. */
export const paymentAccountFormSchema = z.discriminatedUnion("provider", [
  z.object({ provider: z.literal("xendit"), secret_key: keyField, callback_token: keyField }),
  z.object({
    provider: z.literal("midtrans"),
    server_key: keyField,
    signature_key: keyField,
    /** Required: buyers pay in the Snap popup on the storefront. */
    client_key: z.string().trim().min(1, "Client Key wajib diisi").max(200),
  }),
]);
export type PaymentAccountForm = z.infer<typeof paymentAccountFormSchema>;

export const pickupSchema = z.object({
  name: z.string(),
  phone: z.string(),
  address: z.string(),
  postal_code: z.string(),
});

/** The shop's own Biteship account. The API key never comes back; the webhook secret must. */
export const COD_LIMIT_DEFAULT = 1_000_000;
export const COD_LIMIT_MIN = 10_000;
export const COD_LIMIT_MAX = 15_000_000;

/** Pengaturan → Pengiriman, COD: on or off, and the largest order it is offered for. */
export const codFormSchema = z.object({
  enabled: z.boolean(),
  limit: rupiahField
    .refine((n) => n >= COD_LIMIT_MIN, "Minimal Rp 10.000")
    .refine((n) => n <= COD_LIMIT_MAX, "Maksimal Rp 15.000.000"),
});
export type CodSettings = z.output<typeof codFormSchema>;

/** Biteship's plans, the monthly order quota each allows (Enterprise is by contract). */
export const BITESHIP_PLANS = ["starter", "grow", "scale", "enterprise"] as const;
export type BiteshipPlan = (typeof BITESHIP_PLANS)[number];
export const BITESHIP_PLAN_OPTIONS: { value: BiteshipPlan; label: string }[] = [
  { value: "starter", label: "Starter · 100 pesanan per bulan" },
  { value: "grow", label: "Grow · 2.000 pesanan per bulan" },
  { value: "scale", label: "Scale · 10.000 pesanan per bulan" },
  { value: "enterprise", label: "Enterprise · pesanan per bulan sesuai kontrak" },
];
/** Which plan fits which monthly volume; the plan itself is set after connecting. */
export const BITESHIP_PLAN_ADVICE =
  "Starter cukup untuk sampai 100 pesanan sebulan, Grow sampai 2.000, Scale sampai 10.000. Di atas itu, pakai Enterprise. Paket Biteship toko diatur setelah akun dihubungkan, jadi pilih yang muat untuk pesanan toko sebelum toko dibuka.";

export const biteshipQuotaSchema = z.object({
  plan: z.enum(BITESHIP_PLANS),
  /** Null on Enterprise. */
  limit: z.number().nullable(),
  used: z.number(),
  /** True from 80% of the limit. */
  warn: z.boolean(),
  /** Set after Biteship refused a booking for the monthly order quota. */
  problem: z.object({ message: z.string(), since: z.string() }).nullable(),
});
export type BiteshipQuota = z.infer<typeof biteshipQuotaSchema>;
export const biteshipPlanFormSchema = z.object({ biteship_plan: z.enum(BITESHIP_PLANS) });
export type BiteshipPlanForm = z.infer<typeof biteshipPlanFormSchema>;

export const shippingAccountSchema = z.object({
  mode: z.enum(["sandbox", "live"]),
  couriers: z.array(z.string()),
  pickup: pickupSchema,
  connected_at: z.string(),
  last_webhook_at: z.string().nullable(),
  /** Why Biteship refuses prices now; buyers get no courier until it is solved. */
  problem: z.object({ message: z.string(), since: z.string() }).nullable().default(null),
  // Default: an API from before COD sends none.
  cod: z
    .object({ enabled: z.boolean(), limit: z.number() })
    .default({ enabled: false, limit: COD_LIMIT_DEFAULT }),
  /** Biteship accounts only: the plan, this month's bookings and the quota warning. */
  quota: biteshipQuotaSchema.nullable().default(null),
  webhook: z.object({ url: z.string(), header: z.string(), secret: z.string() }),
});
/** `GET /v1/shop/shipping-account`; connect, edit and disconnect answer the same. */
export const shippingSettingsSchema = z.object({
  account: shippingAccountSchema.nullable(),
  suggested_pickup: pickupSchema.nullable(),
  available_couriers: z.array(z.object({ code: z.string(), name: z.string() })),
});
export type ShippingAccount = z.infer<typeof shippingAccountSchema>;
export type ShippingSettings = z.infer<typeof shippingSettingsSchema>;
/** Couriers are off when the API has no `PAYMENT_CREDENTIALS_KEY`. */
export type ShippingState = { available: false } | { available: true; settings: ShippingSettings };

/** Where couriers collect: required in full by the connect and edit forms. */
export const shippingPickupSchema = z.object({
  name: z.string().trim().min(1, "Wajib diisi").max(100, "Maksimal 100 karakter"),
  phone: z
    .string()
    .trim()
    .regex(/^\+?\d{8,15}$/, "Nomor HP tidak valid"),
  address: z.string().trim().min(1, "Wajib diisi").max(255, "Maksimal 255 karakter"),
  postal_code: z
    .string()
    .trim()
    .regex(/^\d{5}$/, "Kode pos harus 5 angka"),
});
/** The limits mirror the API's. */
export const shippingDetailsFormSchema = z.object({
  couriers: z.array(z.string()).min(1, "Pilih minimal satu kurir"),
  pickup: shippingPickupSchema,
});
export const connectShippingFormSchema = shippingDetailsFormSchema.extend({
  api_key: z.string().trim().min(1, "Wajib diisi").max(500),
});
export type ShippingDetailsForm = z.infer<typeof shippingDetailsFormSchema>;
export type ConnectShippingForm = z.infer<typeof connectShippingFormSchema>;

/** One courier service with its price. */
export const courierRateSchema = z.object({
  courier_code: z.string(),
  courier: z.string(),
  service_code: z.string(),
  service: z.string(),
  cost: z.number(),
  etd_days: z.string(),
  cod: z.boolean(),
});
export type CourierRate = z.infer<typeof courierRateSchema>;
export type ServiceChoice = Pick<CourierRate, "courier_code" | "service_code">;
/** Unique within one list of prices. */
export const rateKey = (r: ServiceChoice) => `${r.courier_code}:${r.service_code}`;

/** `1-2` → `1-2 hari`; nothing when Biteship gave no estimate. */
export const deliveryTime = (etd: string) => (etd ? `${etd} hari` : "");
export const BITESHIP_DASHBOARD = "https://dashboard.biteship.com";

/** `POST /v1/shop/shipping-account/try`, test keys only. */
export const tryCourierResultSchema = z.object({
  rates: z.array(courierRateSchema),
  booking: z.object({ tracking_number: z.string().nullable(), status: z.string() }).nullable(),
});
export type TryCourierForm = { postal_code: string; book?: ServiceChoice };
export type TryCourierResult = z.infer<typeof tryCourierResultSchema>;

// ── Pemasaran (pixels and Search Console) ───────────────────────────────────

/** The last Conversions API delivery to one provider; null until the first try. */
const serverEventDeliverySchema = z
  .object({ last_sent_at: z.string().nullable(), last_error: z.string().nullable() })
  .nullable();

/** Plan features the Pemasaran screens and the product form lock on. */
export const marketingFeaturesSchema = z.object({
  server_events: z.boolean(),
  seo_overrides: z.boolean(),
  catalog_feed: z.boolean(),
});
export type MarketingFeatures = z.infer<typeof marketingFeaturesSchema>;

/**
 * `GET/PATCH /v1/shop/marketing`: the shop's public tracking and verification ids, whether the
 * Conversions API tokens are stored (never the tokens), their last delivery, the plan features
 * and the catalog feed URLs. The stage 3 fields default so an older API still parses.
 */
export const shopMarketingSchema = z.object({
  ga4_id: z.string().nullable(),
  meta_pixel_id: z.string().nullable(),
  tiktok_pixel_id: z.string().nullable(),
  google_site_verification: z.string().nullable(),
  /** The Bing Webmaster Tools `msvalidate.01` code; defaults for an API without it. */
  bing_site_verification: z.string().nullable().default(null),
  meta_test_event_code: z.string().nullable().default(null),
  meta_capi_token_set: z.boolean().default(false),
  tiktok_events_token_set: z.boolean().default(false),
  server_events: z
    .object({ meta: serverEventDeliverySchema, tiktok: serverEventDeliverySchema })
    .default({ meta: null, tiktok: null }),
  features: marketingFeaturesSchema.default({
    server_events: false,
    seo_overrides: false,
    catalog_feed: false,
  }),
  feed_urls: z.object({ google: z.string(), meta: z.string() }).nullable().default(null),
});
export type ShopMarketing = z.infer<typeof shopMarketingSchema>;
export type ServerEventDelivery = ShopMarketing["server_events"]["meta"];

/** The write-only Conversions API tokens: a string sets, `null` clears, absent keeps. */
export const SERVER_EVENT_TOKENS = ["meta_capi_token", "tiktok_events_token"] as const;
export type ServerEventToken = (typeof SERVER_EVENT_TOKENS)[number];

export type ShopMarketingPatch = Partial<
  Pick<
    ShopMarketing,
    | "ga4_id"
    | "meta_pixel_id"
    | "tiktok_pixel_id"
    | "google_site_verification"
    | "bing_site_verification"
    | "meta_test_event_code"
  >
> &
  Partial<Record<ServerEventToken, string | null>>;

/** A pasted `<meta name="google-site-verification" content="…" />` becomes its content. */
export function extractVerification(input: string): string {
  const value = input.trim();
  const tag = /content\s*=\s*["']([^"']*)["']/i.exec(value);
  return value.startsWith("<") && tag ? tag[1].trim() : value;
}

/** An optional id: trimmed (and upper-cased when asked), checked by `pattern`, empty is `null`. */
function idField(pattern: RegExp, message: string, upper = false) {
  return z
    .string()
    .transform((v) => (upper ? v.trim().toUpperCase() : v.trim()))
    .refine((v) => v === "" || pattern.test(v), message)
    .transform((v) => (v === "" ? null : v));
}

export const marketingFormSchema = z.object({
  ga4_id: idField(/^G-[A-Z0-9]{4,15}$/, "ID GA4 diawali G-, contoh G-ABC123XYZ", true),
  meta_pixel_id: idField(/^\d{10,20}$/, "ID Meta Pixel 10–20 angka"),
  tiktok_pixel_id: idField(
    /^[A-Z0-9]{15,25}$/,
    "ID TikTok Pixel 15–25 huruf besar atau angka",
    true
  ),
  google_site_verification: z
    .string()
    .transform(extractVerification)
    .refine(
      (v) => v === "" || /^[A-Za-z0-9_-]{10,100}$/.test(v),
      "Kode verifikasi 10–100 huruf, angka, - atau _"
    )
    .transform((v) => (v === "" ? null : v)),
  bing_site_verification: z
    .string()
    .transform(extractVerification)
    .refine((v) => v === "" || /^[A-Fa-f0-9]{32}$/.test(v), "Kode verifikasi Bing tidak valid")
    .transform((v) => (v === "" ? null : v)),
});

/** The Conversions API form: a blank token keeps the stored one; a blank test code clears it. */
export const serverEventsFormSchema = z.object({
  meta_capi_token: z.string().trim().max(1000, "Token maksimal 1000 karakter"),
  tiktok_events_token: z.string().trim().max(1000, "Token maksimal 1000 karakter"),
  meta_test_event_code: z
    .string()
    .trim()
    .refine((v) => v === "" || /^[A-Za-z0-9_-]{1,50}$/.test(v), "Kode uji 1–50 huruf atau angka")
    .transform((v) => (v === "" ? null : v)),
});
export type ServerEventsFormInput = z.input<typeof serverEventsFormSchema>;
export type ServerEventsFormValues = z.output<typeof serverEventsFormSchema>;

/** The PATCH of the Conversions API form: typed tokens, and the test code when it changed. */
export function serverEventsPatch(
  values: ServerEventsFormValues,
  saved: Pick<ShopMarketing, "meta_test_event_code">
): ShopMarketingPatch {
  const patch: ShopMarketingPatch = {};
  for (const token of SERVER_EVENT_TOKENS) if (values[token]) patch[token] = values[token];
  if (values.meta_test_event_code !== saved.meta_test_event_code)
    patch.meta_test_event_code = values.meta_test_event_code;
  return patch;
}

/** GET, POST /v1/shop/refund-consent: the seller's consent to automatic refunds. */
export const refundConsentViewSchema = z.object({
  /** Only a shop in its masa awal must consent before it takes online payments. */
  required: z.boolean(),
  /** The newest text version. */
  version: z.string(),
  /** The consent that stands, of any version; null when none or withdrawn. */
  consent: z
    .object({ version: z.string(), accepted_at: z.string(), accepted_by_name: z.string() })
    .nullable(),
  /** The standing consent covers the newest version. */
  current: z.boolean(),
});
export type RefundConsentView = z.infer<typeof refundConsentViewSchema>;

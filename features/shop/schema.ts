import { CHANNEL_TYPES } from "@mono/commerce";
import { z } from "zod";

import { intField } from "@/lib/form-fields";
import { rupiahField } from "@/lib/money";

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
  slug: z.string(),
  name: z.string(),
  domain: z.string().nullable(),
  status: z.enum(["active", "suspended"]),
  order_expiry_hours: z.number(),
  bank_transfer: bankTransferSchema.nullable(),
  flat_shipping_cost: z.number(),
  storefront_revalidate_url: z.string().nullable(),
  has_revalidate_secret: z.boolean(),
  timezone: z.enum(["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"]),
  billing_email: z.string().nullable(),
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

/** `GET /v1/shop/payment-account`: the shop's own Xendit account, or null. Secrets never come back. */
export const paymentAccountSchema = z
  .object({
    provider: z.literal("xendit"),
    status: z.literal("active"),
    connected_at: z.string(),
    last_webhook_at: z.string().nullable(),
    webhook_url: z.string(),
  })
  .nullable();
export type PaymentAccount = NonNullable<z.infer<typeof paymentAccountSchema>>;

/** Online payment is off (no `PAYMENT_CREDENTIALS_KEY` on the API) or the account, if any. */
export type PaymentAccountState =
  | { available: false }
  | { available: true; account: PaymentAccount | null };

export const paymentAccountFormSchema = z.object({
  secret_key: z.string().trim().min(1, "Wajib diisi").max(200),
  callback_token: z.string().trim().min(1, "Wajib diisi").max(200),
});
export type PaymentAccountForm = z.infer<typeof paymentAccountFormSchema>;

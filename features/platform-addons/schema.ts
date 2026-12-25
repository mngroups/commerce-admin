import { formatIndonesianNumber } from "@mono/utils";
import { z } from "zod";

import {
  ADDON_COLORS,
  ADDON_FORM_FIELDS,
  ADDON_ICONS,
  type Addon,
  type AddonFormField,
  addonSchema,
  PURCHASE_STATUS_LABELS,
  purchaseSchema,
} from "@/features/addons/schema";
import { parseRupiah } from "@/lib/money";

// ── Queue ──────────────────────────────────────────────────────────────────

/** A row of GET /v1/platform/addon-purchases: the seller's purchase plus its shop. */
export const queueRowSchema = purchaseSchema.extend({ shop_id: z.string(), shop_name: z.string() });
export type QueueRow = z.infer<typeof queueRowSchema>;
export const queueSchema = z.object({ items: z.array(queueRowSchema), total: z.number() });
export type Queue = z.infer<typeof queueSchema>;
export type QueueParams = { page: number; page_size: number; status: string };

/** GET /v1/platform/addon-purchases/{id}: with the shop's email and the products' names. */
export const operatorPurchaseSchema = queueRowSchema.extend({
  shop_billing_email: z.string().nullable(),
  products: z.array(z.object({ id: z.string(), name: z.string() })),
});
/** `attachment_urls` are the seller's files as links, in `answers.attachments` order. */
export type OperatorPurchase = z.infer<typeof operatorPurchaseSchema> & {
  attachment_urls: string[];
};

/** The queue's status filter; the first is the API's default (what needs work). */
export const QUEUE_FILTERS: { value: string; label: string }[] = [
  { value: "queued,in_progress", label: "Antre + Dikerjakan" },
  { value: "queued", label: PURCHASE_STATUS_LABELS.queued },
  { value: "in_progress", label: PURCHASE_STATUS_LABELS.in_progress },
  { value: "awaiting_payment", label: PURCHASE_STATUS_LABELS.awaiting_payment },
  { value: "done", label: PURCHASE_STATUS_LABELS.done },
  { value: "cancelled", label: PURCHASE_STATUS_LABELS.cancelled },
  { value: "awaiting_payment,queued,in_progress,done,cancelled", label: "Semua status" },
];
export const DEFAULT_QUEUE_FILTER = QUEUE_FILTERS[0].value;

// ── Catalog ────────────────────────────────────────────────────────────────

export const addonListSchema = z.object({ items: z.array(addonSchema) });
export type AddonBody = Omit<Addon, "id">;

/** What the purchase form asks, by the label the seller sees. */
export const FORM_FIELD_LABELS: Record<AddonFormField, string> = {
  contact_whatsapp: "Nomor WhatsApp",
  daily_budget: "Budget iklan harian",
  product_ids: "Produk yang diiklankan",
  attachments: "Unggah materi",
  material_link: "Link materi",
  notes: "Catatan",
};

/** "Yang didapat" rows the form allows; the API refuses a sixth. */
export const MAX_HIGHLIGHTS = 5;

const hasPrice = (price: string | undefined) => (parseRupiah(price ?? "") ?? 0) > 0;
const required = (label: string, max: number) =>
  z.string().trim().min(1, `${label} wajib diisi`).max(max, `Maksimal ${max} karakter`);

/** Client hints mirroring the API; the API's own message wins on anything else. */
export const addonFormSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(1, "Kode wajib diisi")
      .max(60, "Maksimal 60 karakter")
      .regex(/^[a-z0-9-]+$/, "Kode hanya huruf kecil, angka dan tanda hubung"),
    name: required("Nama", 80),
    summary: required("Ringkasan", 160),
    description: required("Deskripsi", 5000),
    price: z.string().refine(hasPrice, "Harga harus lebih dari nol"),
    form_fields: z.array(z.enum(ADDON_FORM_FIELDS)),
    active: z.boolean(),
    position: z.string().regex(/^\d{1,4}$/, "Urutan berupa angka 0 sampai 1000"),
    tagline: z.string().trim().max(80, "Maksimal 80 karakter"),
    icon: z.enum(ADDON_ICONS),
    color: z.enum(ADDON_COLORS),
    // Blank rows are allowed while typing; bodyOf drops them.
    highlights: z
      .array(z.object({ text: z.string().trim().max(80, "Maksimal 80 karakter") }))
      .max(MAX_HIGHLIGHTS),
  })
  // Runs even when another field is wrong, so the hint shows with the rest.
  .refine((v) => !v.active || hasPrice(v.price), {
    path: ["active"],
    message: "Isi harga dulu sebelum mengaktifkan",
    when: () => true,
  });
export type AddonFormValues = z.input<typeof addonFormSchema>;

export const EMPTY_ADDON: AddonFormValues = {
  code: "",
  name: "",
  summary: "",
  description: "",
  price: "",
  form_fields: [],
  active: false,
  position: "0",
  tagline: "",
  icon: "sparkles",
  color: "teal",
  highlights: [{ text: "" }],
};

export function valuesOf(addon: Addon): AddonFormValues {
  return {
    code: addon.code,
    name: addon.name,
    summary: addon.summary,
    description: addon.description,
    price: formatIndonesianNumber(addon.price),
    form_fields: [...addon.form_fields],
    active: addon.active,
    position: String(addon.position),
    tagline: addon.tagline,
    icon: addon.icon,
    color: addon.color,
    highlights: addon.highlights.length
      ? addon.highlights.map((text) => ({ text }))
      : [{ text: "" }],
  };
}

/** The body for POST and PATCH /v1/platform/addons; fields in the purchase form's order. */
export function bodyOf(v: AddonFormValues): AddonBody {
  return {
    code: v.code.trim(),
    name: v.name.trim(),
    summary: v.summary.trim(),
    description: v.description.trim(),
    price: parseRupiah(v.price) ?? 0,
    form_fields: ADDON_FORM_FIELDS.filter((f) => v.form_fields.includes(f)),
    active: v.active,
    position: Number(v.position),
    tagline: v.tagline.trim(),
    highlights: v.highlights.map((h) => h.text.trim()).filter(Boolean),
    icon: v.icon,
    color: v.color,
  };
}

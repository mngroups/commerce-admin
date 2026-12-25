import type { StatusTone } from "@mono/ui";
import { z } from "zod";
import { parseRupiah } from "@/lib/money";
import { snapPopupSchema } from "@/lib/payments/snap";

export const ADDON_FORM_FIELDS = [
  "contact_whatsapp",
  "daily_budget",
  "product_ids",
  "attachments",
  "material_link",
  "notes",
] as const;
export type AddonFormField = (typeof ADDON_FORM_FIELDS)[number];

export const PURCHASE_STATUSES = [
  "awaiting_payment",
  "queued",
  "in_progress",
  "done",
  "cancelled",
] as const;
export type PurchaseStatus = (typeof PURCHASE_STATUSES)[number];

/** GET /v1/shop/addons/{code} and each catalog item. */
export const addonSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  summary: z.string(),
  description: z.string(),
  price: z.number(),
  form_fields: z.array(z.enum(ADDON_FORM_FIELDS)),
  active: z.boolean(),
  position: z.number(),
});
export type Addon = z.infer<typeof addonSchema>;

/** GET /v1/shop/addons. */
export const catalogSchema = z.object({
  items: z.array(addonSchema),
  buyable: z.boolean(),
  blocked_reason: z.string().nullable(),
});
export type Catalog = z.infer<typeof catalogSchema>;

/** What the seller filled in at purchase; only the add-on's own fields are present. */
export const answersSchema = z.object({
  contact_whatsapp: z.string().optional(),
  daily_budget: z.number().optional(),
  product_ids: z.array(z.string()).optional(),
  attachments: z.array(z.string()).optional(),
  material_link: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
});
export type Answers = z.infer<typeof answersSchema>;

/** One purchase, as the seller sees it. */
export const purchaseSchema = z.object({
  id: z.string(),
  addon_code: z.string(),
  addon_name: z.string(),
  price: z.number(),
  status: z.enum(PURCHASE_STATUSES),
  answers: answersSchema,
  operator_note: z.string().nullable(),
  operator_note_at: z.string().nullable(),
  cancel_reason: z.string().nullable(),
  invoice: z.object({
    id: z.string(),
    number: z.string(),
    status: z.enum(["draft", "issued", "paid", "void"]),
    total: z.number(),
    due_at: z.string().nullable(),
    payment_url: z.string().nullable(),
    /** Opens Midtrans Snap in a popup; null keeps the hosted page. */
    popup: snapPopupSchema,
  }),
  created_at: z.string(),
  paid_at: z.string().nullable(),
  started_at: z.string().nullable(),
  done_at: z.string().nullable(),
  cancelled_at: z.string().nullable(),
});
export type Purchase = z.infer<typeof purchaseSchema>;
export const purchaseListSchema = z.object({ items: z.array(purchaseSchema), total: z.number() });
export type PurchaseList = z.infer<typeof purchaseListSchema>;
export type PageParams = { page: number; page_size: number };

// ── Display ────────────────────────────────────────────────────────────────

export const PURCHASE_STATUS_LABELS: Record<PurchaseStatus, string> = {
  awaiting_payment: "Menunggu pembayaran",
  queued: "Antre",
  in_progress: "Dikerjakan",
  done: "Selesai",
  cancelled: "Batal",
};

export function purchaseTone(status: PurchaseStatus): StatusTone {
  switch (status) {
    case "awaiting_payment":
      return "warning";
    case "queued":
    case "in_progress":
      return "info";
    case "done":
      return "success";
    default:
      return "default";
  }
}

/** Ads-setup add-ons say the ad budget is paid to the platform, not to MN. */
export const isAdsSetup = (code: string) => code.startsWith("ads-setup");

/** `+6281234567890` → `https://wa.me/6281234567890`. */
export const waLink = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "")}`;

// ── Purchase form ──────────────────────────────────────────────────────────

const PHONE = /^(\+?62|0)8[0-9]{7,12}$/;

/** Client-side checks mirroring the API; the API's own message wins on anything else. */
export function purchaseFormSchema(fields: readonly AddonFormField[]) {
  const has = (f: AddonFormField) => fields.includes(f);
  return z.object({
    contact_whatsapp: has("contact_whatsapp")
      ? z
          .string()
          .trim()
          .refine((v) => PHONE.test(v.replace(/[\s().-]/g, "")), "Nomor WhatsApp tidak valid")
      : z.string().optional(),
    daily_budget: has("daily_budget")
      ? z.string().refine((v) => (parseRupiah(v) ?? 0) > 0, "Budget harian harus lebih dari nol")
      : z.string().optional(),
    product_ids: has("product_ids")
      ? z.array(z.string()).min(1, "Pilih minimal satu produk")
      : z.array(z.string()).optional(),
    material_link: z
      .string()
      .trim()
      .refine((v) => v === "" || /^https:\/\/\S+$/.test(v), "Link materi harus https")
      .optional(),
    notes: z.string().max(1000, "Maksimal 1000 karakter").optional(),
  });
}
/** Form values; `daily_budget` is the formatted text ("100.000"), read back by `answersOf`. */
export type PurchaseFormValues = z.infer<ReturnType<typeof purchaseFormSchema>>;

/** The body for POST /v1/shop/addons/{code}/purchases: only the add-on's own fields. */
export function answersOf(
  fields: readonly AddonFormField[],
  v: Partial<PurchaseFormValues>,
  attachments: string[]
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    if (f === "attachments") out.attachments = attachments;
    else if (f === "material_link") out.material_link = v.material_link?.trim() || null;
    else if (f === "notes") out.notes = v.notes?.trim() || null;
    else if (f === "daily_budget") out.daily_budget = parseRupiah(v.daily_budget ?? "");
    else out[f] = v[f];
  }
  return out;
}

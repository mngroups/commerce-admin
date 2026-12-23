import type { Addon, Catalog, Purchase } from "@/features/addons/schema";

export const ADDON: Addon = {
  id: "a1",
  code: "ads-setup-meta",
  name: "Setup Iklan Meta",
  summary: "Tim kami menyiapkan akun iklan Meta.",
  description: "Yang dikerjakan:\n- Pixel dan CAPI",
  price: 750_000,
  form_fields: [
    "contact_whatsapp",
    "daily_budget",
    "product_ids",
    "attachments",
    "material_link",
    "notes",
  ],
  active: true,
  position: 1,
};

export const CATALOG: Catalog = { items: [ADDON], buyable: true, blocked_reason: null };

export const PURCHASE: Purchase = {
  id: "p1",
  addon_code: "ads-setup-meta",
  addon_name: "Setup Iklan Meta",
  price: 750_000,
  status: "awaiting_payment",
  answers: {
    contact_whatsapp: "+6281234567890",
    daily_budget: 100_000,
    product_ids: ["prod-1"],
    attachments: [],
    material_link: null,
    notes: null,
  },
  operator_note: null,
  operator_note_at: null,
  cancel_reason: null,
  invoice: {
    id: "inv1",
    number: "OMZ/2612/0007",
    status: "issued",
    total: 750_000,
    due_at: "2026-12-30T04:00:00Z",
    payment_url: "https://pay.test/inv_1",
  },
  created_at: "2026-12-23T04:00:00Z",
  paid_at: null,
  started_at: null,
  done_at: null,
  cancelled_at: null,
};

import type { Invoice } from "@/features/billing/schema";

export const INVOICE: Invoice = {
  id: "inv1",
  shop_id: "shop-1",
  shop_name: "Toko Contoh",
  period: "2026-12",
  kind: "monthly",
  addon_purchase_id: null,
  number: "OMZ/2612/0001",
  status: "issued",
  total: 149000,
  due_at: "2026-12-28T04:00:00.000Z",
  issued_at: "2026-12-14T04:00:00.000Z",
  paid_at: null,
  payment_url: null,
  popup: null,
  lines: [
    {
      id: "line1",
      kind: "subscription",
      description: "Langganan Starter 2026-12",
      quantity: 1,
      amount: 149000,
      created_by: "system",
    },
  ],
};

export const ADDON_INVOICE: Invoice = {
  ...INVOICE,
  id: "inv9",
  kind: "addon",
  addon_purchase_id: "p1",
  number: "OMZ/2612/0009",
  total: 750000,
  lines: [
    {
      id: "line9",
      kind: "addon",
      description: "Setup Iklan Meta",
      quantity: 1,
      amount: 750000,
      created_by: "system",
    },
  ],
};

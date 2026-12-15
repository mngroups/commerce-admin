import type { Attention } from "@/features/platform-billing/schema";

export const ATTENTION: Attention = {
  trials_ended: [
    {
      shop_id: "shop-1",
      shop_name: "Toko Contoh",
      plan_code: "mulai",
      trial_ended_at: "2026-12-10T04:00:00.000Z",
    },
  ],
  overdue: [
    {
      invoice_id: "inv9",
      number: "OMZ/2611/0003",
      shop_id: "shop-2",
      shop_name: "Toko Telat",
      total: 250000,
      due_at: "2026-12-01T04:00:00.000Z",
      days_overdue: 14,
    },
  ],
};

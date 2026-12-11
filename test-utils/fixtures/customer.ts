import type { CustomerDetail } from "@/features/customers/schema";

export const CUSTOMER: CustomerDetail = {
  buyer_id: "b1",
  name: "Budi Santoso",
  email: "budi@contoh.id",
  phone: "081234567890",
  order_count: 1200,
  total_spent: 470000,
  last_order_at: "2026-12-10T02:00:00Z",
  marketing_consent: true,
  first_order_at: "2026-11-01T02:00:00Z",
  note: "Suka ukuran L",
  orders: [
    {
      id: "o1",
      number: "INV/261210/0001",
      status: "completed",
      total: 235000,
      created_at: "2026-12-10T02:00:00Z",
    },
  ],
};

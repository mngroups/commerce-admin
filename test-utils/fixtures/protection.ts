import type { Protection, ShopRefund } from "@/features/platform-shops/protection-schema";

export const PROTECTION: Protection = {
  in_trial: true,
  trial_graduated_at: null,
  delivered_count: 7,
  missed_deadlines_30d: 2,
  refunds: { requested: 1, succeeded: 3, failed: 2, manual: 1 },
  quota_problem: null,
  frozen: null,
  consent: { current: false, latest_version: "2026-12-22", history: [] },
  events: [],
};

export const REFUNDS: ShopRefund[] = [
  {
    id: "r1",
    order_number: "ORD-001",
    amount: 150000,
    status: "failed",
    provider: "midtrans",
    failure: "balance",
    created_at: "2026-12-20T03:00:00.000Z",
    settled_at: null,
    settle_note: null,
  },
  {
    id: "r2",
    order_number: "ORD-002",
    amount: 90000,
    status: "succeeded",
    provider: "midtrans",
    failure: null,
    created_at: "2026-12-19T03:00:00.000Z",
    settled_at: "2026-12-19T04:00:00.000Z",
    settle_note: null,
  },
];

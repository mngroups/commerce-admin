import type { Voucher } from "@/features/vouchers/schema";

export const VOUCHER: Voucher = {
  id: "vc1",
  code: "HEMAT10",
  kind: "percent",
  value: 10,
  max_discount: 20000,
  min_spend: 100000,
  quota: 100,
  per_buyer_limit: 1,
  used_count: 3,
  starts_at: "2026-12-09T16:00:00.000Z",
  ends_at: "2026-12-31T15:59:59.999Z",
  active: true,
};

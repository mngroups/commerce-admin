import type { Metadata } from "next";

import { VouchersPage } from "@/features/vouchers/components/vouchers-page";

export const metadata: Metadata = { title: "Voucher" };

export default function Page() {
  return <VouchersPage />;
}

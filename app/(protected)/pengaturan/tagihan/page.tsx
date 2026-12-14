import type { Metadata } from "next";

import { InvoicesPage } from "@/features/billing/components/invoices-page";

export const metadata: Metadata = { title: "Tagihan" };

export default function Page() {
  return <InvoicesPage />;
}

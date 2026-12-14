import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PlatformInvoicesPage } from "@/features/platform-billing/components/platform-invoices-page";
import { isSingleShop } from "@/lib/env";

export const metadata: Metadata = { title: "Tagihan toko" };

/** SaaS only: a jual-putus deployment has no Omza billing. */
export default function Page() {
  if (isSingleShop()) notFound();
  return <PlatformInvoicesPage />;
}

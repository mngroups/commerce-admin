import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { StorefrontPage } from "@/features/storefront/components/storefront-page";
import { isSingleShop } from "@/lib/env";

export const metadata: Metadata = { title: "Tampilan toko" };

/** SaaS only: a jual-putus shop runs its own storefront, not the Omza one. */
export default function Page() {
  if (isSingleShop()) notFound();
  return <StorefrontPage />;
}

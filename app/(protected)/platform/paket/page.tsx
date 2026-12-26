import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PlansPage } from "@/features/platform-plans/components/plans-page";
import { isSingleShop } from "@/lib/env";

export const metadata: Metadata = { title: "Paket & harga" };

/** SaaS only, as the shop list. */
export default function Page() {
  if (isSingleShop()) notFound();
  return <PlansPage />;
}

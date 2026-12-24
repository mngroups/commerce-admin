import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AddonsPage } from "@/features/addons/components/addons-page";
import { isSingleShop } from "@/lib/env";

export const metadata: Metadata = { title: "Add-ons" };

/** SaaS only: a jual-putus deployment buys nothing from MN. */
export default function Page() {
  if (isSingleShop()) notFound();
  return <AddonsPage />;
}

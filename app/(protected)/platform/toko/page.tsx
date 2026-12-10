import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PlatformShopsPage } from "@/features/platform-shops/components/platform-shops-page";
import { isSingleShop } from "@/lib/env";

export const metadata: Metadata = { title: "Toko" };

/** SaaS only: a jual-putus deployment has one shop and no platform list. */
export default function Page() {
  if (isSingleShop()) notFound();
  return <PlatformShopsPage />;
}

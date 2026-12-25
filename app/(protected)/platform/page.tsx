import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PlatformOverviewPage } from "@/features/platform-overview/components/platform-overview-page";
import { isSingleShop } from "@/lib/env";

export const metadata: Metadata = { title: "Dashboard Platform" };

/** SaaS only: a jual-putus deployment has one shop and no platform to sum up. */
export default function Page() {
  if (isSingleShop()) notFound();
  return <PlatformOverviewPage />;
}

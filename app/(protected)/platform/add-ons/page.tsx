import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PlatformAddonsPage } from "@/features/platform-addons/components/platform-addons-page";
import { isSingleShop } from "@/lib/env";

export const metadata: Metadata = { title: "Add-ons toko" };

/** SaaS only, as the shop list. */
export default function Page() {
  if (isSingleShop()) notFound();
  return <PlatformAddonsPage />;
}

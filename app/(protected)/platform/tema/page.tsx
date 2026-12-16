import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PlatformThemesPage } from "@/features/platform-themes/components/platform-themes-page";
import { isSingleShop } from "@/lib/env";

export const metadata: Metadata = { title: "Tema toko" };

/** SaaS only, as the shop list. */
export default function Page() {
  if (isSingleShop()) notFound();
  return <PlatformThemesPage />;
}

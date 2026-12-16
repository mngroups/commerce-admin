import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ImportThemePage } from "@/features/platform-themes/components/import-theme-page";
import { isSingleShop } from "@/lib/env";

export const metadata: Metadata = { title: "Impor tema" };

/** SaaS only, as the shop list. */
export default function Page() {
  if (isSingleShop()) notFound();
  return <ImportThemePage />;
}

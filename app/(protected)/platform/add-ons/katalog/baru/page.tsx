import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AddonFormPage } from "@/features/platform-addons/components/addon-form";
import { isSingleShop } from "@/lib/env";

export const metadata: Metadata = { title: "Tambah add-on" };

/** SaaS only, as the shop list. */
export default function Page() {
  if (isSingleShop()) notFound();
  return <AddonFormPage />;
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AddonFormPage } from "@/features/platform-addons/components/addon-form";
import { isSingleShop } from "@/lib/env";

export const metadata: Metadata = { title: "Ubah add-on" };

/** SaaS only, as the shop list. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  if (isSingleShop()) notFound();
  const { id } = await params;
  return <AddonFormPage id={id} />;
}

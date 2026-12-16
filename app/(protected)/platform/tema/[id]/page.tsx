import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ThemeDetailPage } from "@/features/platform-themes/components/theme-detail-page";
import { isSingleShop } from "@/lib/env";

export const metadata: Metadata = { title: "Detail tema" };

/** SaaS only, as the shop list. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  if (isSingleShop()) notFound();
  const { id } = await params;
  return <ThemeDetailPage id={id} />;
}

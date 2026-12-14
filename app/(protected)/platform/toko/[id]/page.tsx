import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ShopDetailPage } from "@/features/platform-shops/components/shop-detail-page";
import { isSingleShop } from "@/lib/env";

export const metadata: Metadata = { title: "Detail toko" };

/** SaaS only, as the shop list. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  if (isSingleShop()) notFound();
  const { id } = await params;
  return <ShopDetailPage id={id} />;
}

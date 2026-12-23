import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PurchaseDetailPage } from "@/features/addons/components/purchase-detail-page";
import { isSingleShop } from "@/lib/env";

export const metadata: Metadata = { title: "Pembelian add-on" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  if (isSingleShop()) notFound();
  const { id } = await params;
  return <PurchaseDetailPage id={id} />;
}

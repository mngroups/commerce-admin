import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { OperatorPurchasePage } from "@/features/platform-addons/components/operator-purchase-page";
import { isSingleShop } from "@/lib/env";

export const metadata: Metadata = { title: "Pesanan add-on" };

/** SaaS only, as the shop list. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  if (isSingleShop()) notFound();
  const { id } = await params;
  return <OperatorPurchasePage id={id} />;
}

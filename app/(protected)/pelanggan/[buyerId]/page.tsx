import type { Metadata } from "next";

import { CustomerDetailPage } from "@/features/customers/components/customer-detail-page";

export const metadata: Metadata = { title: "Detail pelanggan" };

export default async function Page({ params }: { params: Promise<{ buyerId: string }> }) {
  const { buyerId } = await params;
  return <CustomerDetailPage buyerId={buyerId} />;
}

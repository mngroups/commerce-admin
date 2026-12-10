import type { Metadata } from "next";

import { OrderDetailPage } from "@/features/orders/components/order-detail-page";

export const metadata: Metadata = { title: "Detail pesanan" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrderDetailPage id={id} />;
}

import type { Metadata } from "next";

import { OrdersPage } from "@/features/orders/components/orders-page";

export const metadata: Metadata = { title: "Pesanan" };

export default function Page() {
  return <OrdersPage />;
}

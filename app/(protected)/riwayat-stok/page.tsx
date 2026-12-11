import type { Metadata } from "next";

import { StockHistoryPage } from "@/features/stock/components/stock-history-page";

export const metadata: Metadata = { title: "Riwayat stok" };

export default function Page() {
  return <StockHistoryPage />;
}

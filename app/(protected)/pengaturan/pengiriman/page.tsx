import type { Metadata } from "next";

import { ShippingSettingsPage } from "@/features/shop/components/settings-pages";

export const metadata: Metadata = { title: "Pengiriman & pesanan" };

export default function Page() {
  return <ShippingSettingsPage />;
}

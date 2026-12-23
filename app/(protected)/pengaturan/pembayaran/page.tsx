import type { Metadata } from "next";

import { PaymentSettingsPage } from "@/features/shop/components/settings-pages";

export const metadata: Metadata = { title: "Pembayaran" };

export default function Page() {
  return <PaymentSettingsPage />;
}

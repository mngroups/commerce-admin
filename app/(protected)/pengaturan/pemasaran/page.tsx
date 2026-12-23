import type { Metadata } from "next";

import { MarketingSettingsPage } from "@/features/shop/components/settings-pages";

export const metadata: Metadata = { title: "Pemasaran" };

export default function Page() {
  return <MarketingSettingsPage />;
}

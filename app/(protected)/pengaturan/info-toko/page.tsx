import type { Metadata } from "next";

import { InfoSettingsPage } from "@/features/shop/components/settings-pages";

export const metadata: Metadata = { title: "Info toko & AI" };

export default function Page() {
  return <InfoSettingsPage />;
}

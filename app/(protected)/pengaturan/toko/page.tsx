import type { Metadata } from "next";

import { ProfileSettingsPage } from "@/features/shop/components/settings-pages";

export const metadata: Metadata = { title: "Profil toko" };

export default function Page() {
  return <ProfileSettingsPage />;
}

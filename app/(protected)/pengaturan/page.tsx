import type { Metadata } from "next";

import { SettingsPage } from "@/features/shop/components/settings-page";
import { getAuthPortalUrl } from "@/lib/app-config";

export const metadata: Metadata = { title: "Pengaturan" };

export default function Page() {
  return <SettingsPage portalUrl={getAuthPortalUrl()} />;
}

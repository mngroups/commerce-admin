import type { Metadata } from "next";

import { AdsPage } from "@/features/ads/components/ads-page";

export const metadata: Metadata = { title: "Iklan" };

export default function Page() {
  return <AdsPage />;
}

import type { Metadata } from "next";

import { GuidePage } from "@/features/guide/components/guide-page";

export const metadata: Metadata = { title: "Panduan" };

export default function Page() {
  return <GuidePage />;
}

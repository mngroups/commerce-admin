import type { Metadata } from "next";

import { AnalyticsPage } from "@/features/analytics/components/analytics-page";

export const metadata: Metadata = { title: "Analisis" };

export default function Page() {
  return <AnalyticsPage />;
}

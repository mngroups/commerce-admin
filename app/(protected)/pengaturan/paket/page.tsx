import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PlanPage } from "@/features/plan/components/plan-page";
import { isSingleShop } from "@/lib/env";

export const metadata: Metadata = { title: "Paket" };

/** SaaS only: a jual-putus shop has no Omza plan. */
export default function Page() {
  if (isSingleShop()) notFound();
  return <PlanPage />;
}

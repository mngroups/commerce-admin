import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PLAN_CODES } from "@/features/plan/schema";
import { PlanDetailPage } from "@/features/platform-plans/components/plan-detail-page";
import { isSingleShop } from "@/lib/env";

export const metadata: Metadata = { title: "Detail paket" };

/** SaaS only, as the shop list. */
export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  if (isSingleShop()) notFound();
  const { code } = await params;
  if (!PLAN_CODES.some((known) => known === code)) notFound();
  return <PlanDetailPage code={code} />;
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AddonDetailPage } from "@/features/addons/components/addon-detail-page";
import { isSingleShop } from "@/lib/env";

export const metadata: Metadata = { title: "Detail add-on" };

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  if (isSingleShop()) notFound();
  const { code } = await params;
  return <AddonDetailPage code={code} />;
}

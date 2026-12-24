"use client";

import { InfoNote, PageHeader, Skeleton } from "@mono/ui";
import Link from "next/link";

import { ListError } from "@/components/list-states";
import { formatRupiah } from "@/lib/money";

import { useAddon, useCatalog } from "../hooks/use-addons";
import { isAdsSetup } from "../schema";
import { PurchaseForm } from "./purchase-form";

const BACK = { href: "/add-ons", label: "Kembali ke Add-ons" };

/** One add-on: what is included, its price, and the purchase form. */
export function AddonDetailPage({ code }: { code: string }) {
  const { data: addon, isLoading, isError, refetch } = useAddon(code);
  const catalog = useCatalog();

  if (isLoading) {
    return (
      <div className="space-y-4" data-testid="addon-detail-skeleton">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }
  if (isError || !addon) {
    return <ListError message="Add-on tidak ditemukan" onRetry={() => refetch()} />;
  }
  const blocked = catalog.data && !catalog.data.buyable ? catalog.data.blocked_reason : null;

  return (
    <div className="max-w-3xl min-w-0 space-y-6 md:space-y-8">
      <PageHeader title={addon.name} subtitle={addon.summary} back={BACK} linkComponent={Link} />
      <section className="space-y-3 rounded-2xl border bg-card p-4 shadow-xs md:p-6">
        <p className="text-2xl font-semibold">{formatRupiah(addon.price)}</p>
        <p className="text-sm whitespace-pre-line">{addon.description}</p>
        {isAdsSetup(addon.code) && (
          <p className="text-sm text-muted-foreground">
            Budget iklan dibayar langsung ke Meta/TikTok, tidak termasuk harga ini.
          </p>
        )}
      </section>
      <section className="space-y-4 rounded-2xl border bg-card p-4 shadow-xs md:p-6">
        <h2 className="text-base font-semibold">Data untuk tim kami</h2>
        {blocked && <InfoNote type="warning" description={blocked} />}
        <PurchaseForm addon={addon} disabled={Boolean(blocked) || !catalog.data} />
      </section>
    </div>
  );
}

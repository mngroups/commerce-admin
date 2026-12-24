"use client";

import { useCan } from "@mono/auth/react";
import { Button, PageHeader, Skeleton, TableEmptyState } from "@mono/ui";
import { cn } from "@mono/utils";
import { Lock, Megaphone } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { RangePicker } from "@/features/analytics/components/analytics-page";
import { type AnalyticsRange, DEFAULT_RANGE } from "@/features/analytics/schema";
import { useShopPlan } from "@/features/plan/hooks/use-shop-plan";
import { featureLock, lockText } from "@/features/plan/lock";
import { useShopTimezone } from "@/features/shop/hooks/use-shop-settings";

import { useAdsReport } from "../hooks/use-ads-report";
import { useMetaStatus } from "../hooks/use-meta-status";
import type { AdsReport } from "../schema";
import { AdsTable } from "./ads-table";
import { MetaConnectCard } from "./meta-connect-card";
import { UrlTemplate } from "./url-template";

const CARD = "min-w-0 rounded-2xl border bg-card shadow-xs";

function LockedCard({ text }: { text: string }) {
  return (
    <section aria-label="Laporan iklan" className={cn(CARD, "p-4 md:p-6")}>
      <div role="note" className="flex items-start gap-3 rounded-xl border bg-muted/40 p-4 text-sm">
        <Lock aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        <div className="space-y-1">
          <p className="font-medium">{text}</p>
          <p className="text-muted-foreground">
            Naik paket untuk melihatnya.{" "}
            <Link href="/pengaturan/paket" className="font-medium text-primary hover:underline">
              Lihat paket
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}

function EmptyState() {
  return (
    <div
      data-testid="ads-empty"
      className={cn(CARD, "flex flex-col items-center gap-3 p-8 text-center")}
    >
      <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Megaphone className="size-6" aria-hidden />
      </span>
      <h2 className="text-base font-semibold">Belum ada data iklan</h2>
      <p className="max-w-md text-sm text-muted-foreground">
        Tempel URL parameters ini di setiap iklan Meta (Ads Manager → iklan → Tracking → URL
        parameters).
      </p>
      <UrlTemplate />
    </div>
  );
}

/** `YYYY-MM-DD` as a long date; the day has no zone, so it is read as UTC. */
function formatDay(day: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`));
}

/** The first day of the range, as `YYYY-MM-DD` in the shop's zone. */
function rangeStart(range: number, timeZone: string) {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date());
  const start = new Date(`${day}T00:00:00Z`);
  start.setUTCDate(start.getUTCDate() - (range - 1));
  return start.toISOString().slice(0, 10);
}

function Report({ data }: { data: AdsReport }) {
  const shopTimezone = useShopTimezone();
  const meta = useMetaStatus(true);
  const cost = data.cost;
  const costSince =
    cost && rangeStart(data.range, data.timezone ?? shopTimezone) < cost.spend_since
      ? formatDay(cost.spend_since)
      : null;
  const costComing = !cost && meta.data !== undefined && !meta.data?.available;
  const since = data.tracking_since
    ? new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: data.timezone ?? shopTimezone,
      }).format(new Date(data.tracking_since))
    : null;
  if (data.campaigns.length === 0) return <EmptyState />;
  return (
    <section aria-label="Penjualan per kampanye" className={cn(CARD, "p-2 md:p-4")}>
      <AdsTable campaigns={data.campaigns} cost={cost !== null} />
      <div className="space-y-1 px-3 pt-3 pb-1 text-xs text-muted-foreground">
        {costComing && <p>Biaya &amp; ROAS: segera, setelah akun Meta bisa dihubungkan.</p>}
        {costSince && <p>{`Biaya tersedia sejak ${costSince}`}</p>}
        {since && <p>{`Data sejak ${since}`}</p>}
      </div>
    </section>
  );
}

export function AdsPage() {
  const canView = useCan("shop.order:view");
  const plan = useShopPlan();
  const [range, setRange] = useState<AnalyticsRange>(DEFAULT_RANGE);
  // The plan is known before the report is asked for: a locked shop never hits the API.
  const locked = featureLock("ads_report", plan.data) !== null;
  const { data, isLoading, isError, refetch } = useAdsReport(
    range,
    canView && !plan.isLoading && !locked
  );

  let body: React.ReactNode;
  if (!canView) {
    body = (
      <p className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">
        Laporan iklan hanya untuk staf yang mengelola pesanan
      </p>
    );
  } else if (locked) {
    body = <LockedCard text={lockText("ads_report", plan.data)} />;
  } else if (isLoading || plan.isLoading) {
    body = <Skeleton data-testid="ads-skeleton" className="h-72 rounded-2xl" />;
  } else if (isError || !data) {
    body = (
      <div className="space-y-3 py-6 text-center">
        <TableEmptyState message="Gagal memuat laporan iklan" />
        <Button variant="outline" className="min-h-10" onClick={() => refetch()}>
          Coba lagi
        </Button>
      </div>
    );
  } else {
    body = <Report data={data} />;
  }

  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      <PageHeader
        title="Iklan"
        subtitle="Penjualan dari setiap kampanye dan iklan Anda"
        linkComponent={Link}
      />
      {canView && !locked && <RangePicker value={range} advanced onChange={setRange} />}
      {canView && !locked && <MetaConnectCard />}
      {body}
    </div>
  );
}

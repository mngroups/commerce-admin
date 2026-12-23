"use client";

import { useCan } from "@mono/auth/react";
import type { PlanFeatureKey } from "@mono/commerce";
import { useIsMobile } from "@mono/hooks";
import { Badge, Button, PageHeader, Skeleton, TableEmptyState } from "@mono/ui";
import { TrendLineChart } from "@mono/ui/charts";
import { cn } from "@mono/utils";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Download,
  Eye,
  Lock,
  type LucideIcon,
  MousePointerClick,
  Percent,
  ShoppingBag,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { useDownload } from "@/features/customers/hooks/use-download";
import { useShopPlan } from "@/features/plan/hooks/use-shop-plan";
import { lockText } from "@/features/plan/lock";
import { useShopTimezone } from "@/features/shop/hooks/use-shop-settings";
import { formatCount } from "@/lib/format";
import { formatRupiah } from "@/lib/money";
import { SHOP_TIMEZONES, type ShopTimezone, TIMEZONE_LABELS } from "@/lib/timezone";

import {
  type Delta,
  delta,
  deviceLabel,
  formatRate,
  formatShare,
  funnelSteps,
  isEmpty,
  operatorLabel,
  pageKindLabel,
  partialTrackingSince,
  rateDelta,
  share,
  sourceLabel,
} from "../helpers/metrics";
import { useAnalytics } from "../hooks/use-analytics";
import {
  ADVANCED_RANGE,
  ANALYTICS_RANGES,
  type Analytics,
  type AnalyticsRange,
  DEFAULT_RANGE,
} from "../schema";

const CARD = "min-w-0 rounded-2xl border bg-card shadow-xs";
/** The catalog's lock message for a feature; neutral while the plan is loading. */
function useLockText(key: PlanFeatureKey): string {
  return lockText(key, useShopPlan().data);
}

export const EMPTY_TEXT = "Belum ada kunjungan. Data muncul setelah toko dikunjungi.";
export const EXPORT_HREF = "/analisis/export";

// ── Rentang ────────────────────────────────────────────────────────────────

export function RangePicker({
  value,
  advanced,
  onChange,
}: {
  value: AnalyticsRange;
  advanced: boolean;
  onChange: (range: AnalyticsRange) => void;
}) {
  const upsell = useLockText("analytics_advanced");
  return (
    <fieldset className="flex flex-wrap items-center gap-2">
      <legend className="sr-only">Rentang waktu</legend>
      {ANALYTICS_RANGES.map((range) => {
        const locked = range === ADVANCED_RANGE && !advanced;
        return (
          <Button
            key={range}
            type="button"
            size="sm"
            variant={range === value ? "default" : "outline"}
            aria-pressed={range === value}
            disabled={locked}
            title={locked ? upsell : undefined}
            className="min-h-10"
            onClick={() => onChange(range)}
          >
            {locked && <Lock aria-hidden />}
            {range} hari
            {locked && (
              <Badge variant="info" className="ml-1">
                Tumbuh
              </Badge>
            )}
          </Button>
        );
      })}
    </fieldset>
  );
}

// ── Unduh CSV ──────────────────────────────────────────────────────────────

function ExportAction({ range, advanced }: { range: AnalyticsRange; advanced: boolean }) {
  const { download, isDownloading } = useDownload();
  const upsell = useLockText("analytics_advanced");
  const href = `${EXPORT_HREF}?range=${range}`;
  if (!advanced) {
    return (
      <div className="flex flex-col gap-1 max-md:items-start md:items-end md:text-right">
        <Button variant="outline" className="min-h-10" disabled>
          <Lock />
          Unduh CSV
        </Button>
        <p className="text-xs text-muted-foreground">{upsell}</p>
      </div>
    );
  }
  return (
    <Button asChild variant="outline" className="min-h-10" aria-disabled={isDownloading}>
      <a
        href={href}
        download
        onClick={(event) => {
          event.preventDefault();
          if (!isDownloading) void download(href, `analisis-${range}d.csv`);
        }}
      >
        <Download />
        Unduh CSV
      </a>
    </Button>
  );
}

// ── KPI ────────────────────────────────────────────────────────────────────

const TONE = {
  up: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  down: "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300",
  flat: "bg-muted text-muted-foreground",
};

function Change({ change }: { change: Delta }) {
  if (change.direction === "neutral") {
    return <span className="text-xs text-muted-foreground">Belum ada pembanding</span>;
  }
  const Arrow =
    change.direction === "down" ? ArrowDownRight : change.direction === "up" ? ArrowUpRight : null;
  return (
    <span
      data-direction={change.direction}
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-medium",
        TONE[change.direction]
      )}
    >
      {Arrow && <Arrow className="size-3" aria-hidden />}
      {change.text}
    </span>
  );
}

type Tile = {
  key: keyof Analytics["totals"];
  label: string;
  icon: LucideIcon;
  format: (n: number) => string;
  rate?: boolean;
};

const TILES: Tile[] = [
  { key: "visitors", label: "Pengunjung", icon: Users, format: formatCount },
  { key: "sessions", label: "Sesi", icon: MousePointerClick, format: formatCount },
  { key: "page_views", label: "Tayangan halaman", icon: Eye, format: formatCount },
  { key: "orders", label: "Pesanan dibayar", icon: ShoppingBag, format: formatCount },
  { key: "revenue", label: "Pendapatan", icon: Wallet, format: formatRupiah },
  { key: "conversion_rate", label: "Konversi", icon: Percent, format: formatRate, rate: true },
];

function Kpis({ data }: { data: Analytics }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-3 2xl:grid-cols-6">
      {TILES.map((tile) => {
        const metric = data.totals[tile.key];
        const Icon = tile.icon;
        return (
          <div
            key={tile.key}
            data-testid={`tile-${tile.key}`}
            className={cn(CARD, "space-y-2 p-3 md:p-4")}
          >
            <div className="flex items-start gap-2">
              <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="size-4" aria-hidden />
              </span>
              <p className="min-w-0 self-center text-xs leading-tight break-words text-muted-foreground md:text-sm">
                {tile.label}
              </p>
            </div>
            <p className="text-lg font-semibold tracking-tight break-words tabular-nums md:text-2xl">
              {tile.format(metric.value)}
            </p>
            <Change change={tile.rate ? rateDelta(metric) : delta(metric)} />
          </div>
        );
      })}
    </div>
  );
}

// ── Corong ─────────────────────────────────────────────────────────────────

function Funnel({ data }: { data: Analytics }) {
  const steps = funnelSteps(data.funnel);
  return (
    <section aria-labelledby="funnel-title" className={cn(CARD, "p-4 md:p-6")}>
      <h2 id="funnel-title" className="text-base font-semibold">
        Corong penjualan
      </h2>
      <p className="text-xs text-muted-foreground">Sesi yang sampai di tiap langkah</p>
      <ol className="mt-4 space-y-3">
        {steps.map((step, i) => (
          <li key={step.key} data-testid={`funnel-${step.key}`} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="flex min-w-0 items-center gap-1.5 font-medium">
                {i > 0 && <ArrowRight className="size-3.5 text-muted-foreground" aria-hidden />}
                {step.label}
              </span>
              <span className="shrink-0 tabular-nums">
                <span className="font-semibold">{formatCount(step.count)}</span>{" "}
                <span className="text-muted-foreground">({formatShare(step.ofStart)})</span>
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${Math.min(100, step.ofStart ?? 0)}%` }}
              />
            </div>
            {i > 0 && (
              <p className="text-xs text-muted-foreground">
                {formatShare(step.ofPrevious)} dari langkah sebelumnya
              </p>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

// ── Grafik harian ──────────────────────────────────────────────────────────

const DAY_LABEL = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const dayLabel = (date: string) => DAY_LABEL.format(new Date(`${date}T00:00:00Z`));

function isShopTimezone(tz: string): tz is ShopTimezone {
  return (SHOP_TIMEZONES as readonly string[]).includes(tz);
}

function DailyChart({ data }: { data: Analytics }) {
  const shopTimezone = useShopTimezone();
  const timezone = isShopTimezone(data.timezone) ? data.timezone : shopTimezone;
  const rows = data.daily.map((d) => ({
    day: dayLabel(d.date),
    visitors: d.visitors,
    page_views: d.page_views,
  }));
  return (
    <section aria-labelledby="daily-title" className={cn(CARD, "p-4 md:p-6 lg:col-span-2")}>
      <h2 id="daily-title" className="text-base font-semibold">
        Per hari
      </h2>
      <p className="text-xs text-muted-foreground">
        {data.range} hari terakhir ({TIMEZONE_LABELS[timezone]})
      </p>
      <div className="mt-4 h-64">
        <TrendLineChart
          className="h-full"
          data={rows}
          xKey="day"
          series={[
            { key: "visitors", label: "Pengunjung", color: "var(--color-primary)" },
            { key: "page_views", label: "Tayangan halaman", color: "#f59e0b" },
          ]}
          valueFormatter={formatCount}
          yTickFormatter={formatCount}
          yMin={0}
          minHeight={200}
          showLegend
        />
      </div>
    </section>
  );
}

// ── Perangkat ──────────────────────────────────────────────────────────────

function Devices({ data }: { data: Analytics }) {
  const total = data.devices.reduce((sum, d) => sum + d.visitors, 0);
  return (
    <section aria-labelledby="devices-title" className={cn(CARD, "p-4 md:p-6")}>
      <h2 id="devices-title" className="text-base font-semibold">
        Perangkat
      </h2>
      <p className="text-xs text-muted-foreground">Pengunjung per perangkat</p>
      {data.devices.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">Belum ada data perangkat</p>
      ) : (
        <ul aria-label="Pengunjung per perangkat" className="mt-3 divide-y">
          {data.devices.map((row) => (
            <li key={row.device} className="space-y-2 py-3">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium">{deviceLabel(row.device)}</span>
                <span className="tabular-nums">
                  {formatCount(row.visitors)}{" "}
                  <span className="text-muted-foreground">
                    ({formatShare(share(row.visitors, total))})
                  </span>
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${Math.min(100, share(row.visitors, total) ?? 0)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ── Sumber dan produk (Tumbuh) ─────────────────────────────────────────────

function LockedCard({
  id,
  title,
  feature,
}: {
  id: string;
  title: string;
  feature: PlanFeatureKey;
}) {
  const upsell = useLockText(feature);
  return (
    <section aria-labelledby={id} className={cn(CARD, "p-4 md:p-6")}>
      <h2 id={id} className="text-base font-semibold">
        {title}
      </h2>
      <div
        role="note"
        className="mt-3 flex items-start gap-3 rounded-xl border bg-muted/40 p-4 text-sm"
      >
        <Lock aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        <div className="space-y-1">
          <p className="font-medium">{upsell}</p>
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

const TH = "px-3 py-2 text-left font-medium whitespace-nowrap";
const TD = "px-3 py-2 whitespace-nowrap";

function Sources({ rows }: { rows: NonNullable<Analytics["sources"]> }) {
  return (
    <section aria-labelledby="sources-title" className={cn(CARD, "p-4 md:p-6")}>
      <h2 id="sources-title" className="text-base font-semibold">
        Sumber pengunjung
      </h2>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">Belum ada data sumber</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b text-muted-foreground">
              <tr>
                <th className={TH}>Sumber</th>
                <th className={cn(TH, "text-right")}>Pengunjung</th>
                <th className={cn(TH, "text-right")}>Sesi</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((row) => (
                <tr key={row.source}>
                  {/* Labels such as "AI (ChatGPT, Perplexity, dll.)" wrap so the table fits a phone. */}
                  <td className="px-3 py-2 font-medium break-words">{sourceLabel(row.source)}</td>
                  <td className={cn(TD, "text-right tabular-nums")}>{formatCount(row.visitors)}</td>
                  <td className={cn(TD, "text-right tabular-nums")}>{formatCount(row.sessions)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

const detailHref = (id: string) => `/produk/${id}`;

/** A table from md up; on a phone a stacked list, so "Lihat detail" fits without scrolling. */
function ProductRows({
  rows,
  canOpen,
}: {
  rows: NonNullable<Analytics["products"]>;
  canOpen: boolean;
}) {
  const isMobile = useIsMobile();
  if (isMobile) {
    return (
      <ul className="mt-3 divide-y">
        {rows.map((row) => (
          <li key={row.product_id} className="space-y-2 py-3">
            <p className="text-sm font-medium break-words">{row.name}</p>
            <p className="text-xs text-muted-foreground tabular-nums">
              {`Dilihat ${formatCount(row.views)} · Ke keranjang ${formatCount(row.add_to_cart)}`}
            </p>
            {canOpen && (
              <Button asChild size="sm" variant="outline" className="min-h-10 w-full">
                <Link href={detailHref(row.product_id)}>Lihat detail</Link>
              </Button>
            )}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b text-muted-foreground">
          <tr>
            <th className={TH}>Produk</th>
            <th className={cn(TH, "text-right")}>Dilihat</th>
            <th className={cn(TH, "text-right")}>Ke keranjang</th>
            {canOpen && <th className={cn(TH, "text-right")}>Aksi</th>}
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((row) => (
            <tr key={row.product_id}>
              <td className={cn(TD, "max-w-56 truncate font-medium")}>{row.name}</td>
              <td className={cn(TD, "text-right tabular-nums")}>{formatCount(row.views)}</td>
              <td className={cn(TD, "text-right tabular-nums")}>{formatCount(row.add_to_cart)}</td>
              {canOpen && (
                <td className={cn(TD, "text-right")}>
                  <Button asChild size="sm" variant="outline" className="min-h-9">
                    <Link href={detailHref(row.product_id)}>Lihat detail</Link>
                  </Button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Products({ rows }: { rows: NonNullable<Analytics["products"]> }) {
  const canOpen = useCan("shop.product:manage");
  return (
    <section aria-labelledby="products-title" className={cn(CARD, "p-4 md:p-6")}>
      <h2 id="products-title" className="text-base font-semibold">
        Produk terpopuler
      </h2>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">Belum ada produk yang dilihat</p>
      ) : (
        <ProductRows rows={rows} canOpen={canOpen} />
      )}
    </section>
  );
}

// ── Dibaca AI (Tumbuh) ─────────────────────────────────────────────────────

export const AI_CAPTION = "Dihitung dari user agent bot";

/** A ranked list of hits with a share bar, as in Perangkat. */
function HitList({
  label,
  rows,
  total,
}: {
  label: string;
  rows: { key: string; name: string; hits: number }[];
  total: number;
}) {
  return (
    <ul aria-label={label} className="divide-y">
      {rows.map((row) => (
        <li key={row.key} className="space-y-2 py-3">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="min-w-0 font-medium break-words">{row.name}</span>
            <span className="shrink-0 tabular-nums">
              {formatCount(row.hits)}{" "}
              <span className="text-muted-foreground">({formatShare(share(row.hits, total))})</span>
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${Math.min(100, share(row.hits, total) ?? 0)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function AiCrawls({ data }: { data: Analytics }) {
  const { ai_crawls: crawls } = data;
  if (crawls.locked) return <LockedCard id="ai-title" title="Dibaca AI" feature="ai_visibility" />;
  const rows = crawls.by_day.map((d) => ({ day: dayLabel(d.day), hits: d.hits }));
  return (
    <section aria-labelledby="ai-title" className={cn(CARD, "space-y-4 p-4 md:p-6")}>
      <div>
        <h2 id="ai-title" className="text-base font-semibold">
          Dibaca AI
        </h2>
        <p className="text-xs text-muted-foreground">
          {`Berapa kali bot AI membaca halaman toko, ${data.range} hari terakhir. ${AI_CAPTION}.`}
        </p>
      </div>
      <p data-testid="ai-total" className="text-2xl font-semibold tabular-nums">
        {formatCount(crawls.total)}{" "}
        <span className="text-sm font-normal text-muted-foreground">kali dibaca</span>
      </p>
      {crawls.total === 0 ? (
        <p className="text-sm text-muted-foreground">
          Belum ada bot AI yang membaca toko di rentang ini.
        </p>
      ) : (
        <>
          <div className="h-56">
            <TrendLineChart
              className="h-full"
              data={rows}
              xKey="day"
              series={[{ key: "hits", label: "Dibaca", color: "var(--color-primary)" }]}
              valueFormatter={formatCount}
              yTickFormatter={formatCount}
              yMin={0}
              minHeight={180}
            />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold">Per operator</h3>
              <HitList
                label="Dibaca per operator"
                total={crawls.total}
                rows={crawls.by_operator.map((r) => ({
                  key: r.operator,
                  name: operatorLabel(r.operator),
                  hits: r.hits,
                }))}
              />
            </div>
            <div>
              <h3 className="text-sm font-semibold">Per jenis halaman</h3>
              <HitList
                label="Dibaca per jenis halaman"
                total={crawls.total}
                rows={crawls.by_page_kind.map((r) => ({
                  key: r.page_kind,
                  name: pageKindLabel(r.page_kind),
                  hits: r.hits,
                }))}
              />
            </div>
          </div>
        </>
      )}
    </section>
  );
}

// ── Halaman ────────────────────────────────────────────────────────────────

function AnalyticsSkeleton() {
  return (
    <div data-testid="analytics-skeleton" className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-6">
        {TILES.map((t) => (
          <Skeleton key={t.key} className="h-28 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-2xl" />
    </div>
  );
}

function EmptyState() {
  return (
    <div
      data-testid="analytics-empty"
      className={cn(CARD, "flex flex-col items-center gap-3 p-8 text-center")}
    >
      <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <BarChart3 className="size-6" aria-hidden />
      </span>
      <p className="max-w-sm text-sm text-muted-foreground">{EMPTY_TEXT}</p>
    </div>
  );
}

const LONG_DATE = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** Tells the seller the range starts before visits were recorded, so conversion counts less. */
function TrackingNote({ data }: { data: Analytics }) {
  const since = partialTrackingSince(data);
  if (!since) return null;
  // A calendar day in the shop's zone: format it as that day, not as an instant.
  const date = LONG_DATE.format(new Date(`${since}T00:00:00Z`));
  return (
    <p
      role="note"
      className="rounded-xl border bg-muted/40 px-4 py-3 text-sm text-muted-foreground"
    >
      {`Kunjungan mulai dicatat sejak ${date}. Angka konversi hanya menghitung pesanan sejak tanggal itu.`}
    </p>
  );
}

function Report({ data }: { data: Analytics }) {
  if (isEmpty(data)) return <EmptyState />;
  return (
    <div className="space-y-6 md:space-y-8">
      <Kpis data={data} />
      <div className="grid gap-4 lg:grid-cols-3">
        <DailyChart data={data} />
        <Devices data={data} />
      </div>
      <Funnel data={data} />
      <div className="grid gap-4 lg:grid-cols-2">
        {data.advanced && data.sources ? (
          <Sources rows={data.sources} />
        ) : (
          <LockedCard id="sources-title" title="Sumber pengunjung" feature="analytics_advanced" />
        )}
        {data.advanced && data.products ? (
          <Products rows={data.products} />
        ) : (
          <LockedCard id="products-title" title="Produk terpopuler" feature="analytics_advanced" />
        )}
      </div>
      <AiCrawls data={data} />
    </div>
  );
}

export function AnalyticsPage() {
  const canView = useCan("shop.order:view");
  const [range, setRange] = useState<AnalyticsRange>(DEFAULT_RANGE);
  const { data, isLoading, isError, refetch } = useAnalytics(range, canView);
  const advanced = data?.advanced ?? false;

  let body: React.ReactNode;
  if (!canView) {
    body = (
      <p className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">
        Analisis toko hanya untuk staf yang mengelola pesanan
      </p>
    );
  } else if (isLoading) {
    body = <AnalyticsSkeleton />;
  } else if (isError || !data) {
    body = (
      <div className="space-y-3 py-6 text-center">
        <TableEmptyState message="Gagal memuat analisis" />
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
        title="Analisis"
        subtitle="Kunjungan dan penjualan toko Anda"
        linkComponent={Link}
      />
      {canView && data && <TrackingNote data={data} />}
      {canView && (
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <RangePicker value={range} advanced={advanced} onChange={setRange} />
          <ExportAction range={range} advanced={advanced} />
        </div>
      )}
      {body}
    </div>
  );
}

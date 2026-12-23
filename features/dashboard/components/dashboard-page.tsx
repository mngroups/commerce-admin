"use client";

import { useCan } from "@mono/auth/react";
import { Button, PageHeader, Skeleton, TableEmptyState } from "@mono/ui";
import { TrendLineChart } from "@mono/ui/charts";
import { cn, formatIndonesianNumber } from "@mono/utils";
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock,
  type LucideIcon,
  PackageMinus,
  ShoppingBag,
  Truck,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { ChannelBadge } from "@/components/channel-badge";
import { LocalDateTime } from "@/components/local-time";
import { OrderStatusLabel } from "@/components/order-status-label";
import { RefundConsentNotice } from "@/features/shop/components/refund-consent-notice";
import { useShopTimezone } from "@/features/shop/hooks/use-shop-settings";
import { formatCount } from "@/lib/format";
import { formatRupiah } from "@/lib/money";
import { TIMEZONE_LABELS } from "@/lib/timezone";

import { useDashboard } from "../hooks/use-dashboard";
import type { Dashboard } from "../schema";

const CARD = "min-w-0 rounded-2xl border bg-card shadow-xs";

// ── Perlu diproses ─────────────────────────────────────────────────────────

type Todo = {
  key: "awaiting_confirmation" | "awaiting_payment" | "ready_to_ship" | "low_stock";
  label: string;
  hint: string;
  icon: LucideIcon;
  tone: string;
  href: string;
  count: (d: Dashboard) => number;
};

const TODOS: Todo[] = [
  {
    key: "awaiting_confirmation",
    label: "Perlu dikonfirmasi",
    hint: "Pesanan COD batal sendiri setelah 24 jam",
    icon: ClipboardCheck,
    tone: "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300",
    href: "/pesanan?status=awaiting_confirmation",
    count: (d) => d.awaiting_confirmation,
  },
  {
    key: "awaiting_payment",
    label: "Menunggu pembayaran",
    hint: "Ingatkan pembeli sebelum batas bayar",
    icon: Clock,
    tone: "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
    href: "/pesanan?status=pending_payment",
    count: (d) => d.awaiting_payment,
  },
  {
    key: "ready_to_ship",
    label: "Siap dikirim",
    hint: "Sudah dibayar, tinggal dikemas",
    icon: Truck,
    tone: "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300",
    href: "/pesanan?status=paid",
    count: (d) => d.ready_to_ship,
  },
  {
    key: "low_stock",
    label: "Stok menipis",
    hint: "Varian dengan sisa 5 atau kurang",
    icon: PackageMinus,
    tone: "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300",
    // Low here includes sold out; the Stok page lists both first, most urgent on top.
    href: "/stok",
    count: (d) => d.low_stock.length,
  },
];

function TodoSection({ data }: { data: Dashboard }) {
  const allDone = TODOS.every((t) => t.count(data) === 0);
  // Most shops take no COD: its tile shows only while orders wait for the seller.
  const todos = TODOS.filter((t) => t.key !== "awaiting_confirmation" || t.count(data) > 0);
  return (
    <section aria-labelledby="todo-title" className="space-y-3">
      <h2 id="todo-title" className="text-base font-semibold">
        Perlu diproses
      </h2>
      {allDone ? (
        <p
          className={cn(
            CARD,
            "flex items-center gap-3 p-4 text-sm text-emerald-800 dark:text-emerald-200"
          )}
        >
          <CheckCircle2 className="size-5 shrink-0 text-emerald-600" aria-hidden />
          Semua beres, tidak ada yang perlu diproses
        </p>
      ) : (
        <div
          className={cn(
            "grid gap-3",
            todos.length > 3 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3"
          )}
        >
          {todos.map((todo) => {
            const n = todo.count(data);
            const Icon = todo.icon;
            return (
              <Link
                key={todo.key}
                href={todo.href}
                data-testid={`tile-${todo.key}`}
                className={cn(
                  CARD,
                  "group flex items-center gap-3 p-4 transition-colors hover:border-primary/40",
                  n === 0 && "opacity-70"
                )}
              >
                <span
                  className={cn(
                    "inline-flex size-10 shrink-0 items-center justify-center rounded-xl",
                    todo.tone
                  )}
                >
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{todo.label}</span>
                  <span className="block truncate text-xs text-muted-foreground">{todo.hint}</span>
                </span>
                <span className="text-2xl font-semibold tabular-nums">{formatCount(n)}</span>
                <ChevronRight
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                  aria-hidden
                />
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}

// ── KPI ────────────────────────────────────────────────────────────────────

/** `+17,5%`, `−50%`, or null when there is nothing to compare with. */
export function changeText(current: number, previous: number): string | null {
  if (previous === 0) return null;
  const pct = ((current - previous) / previous) * 100;
  const text = `${formatIndonesianNumber(Math.abs(pct), { maximumFractionDigits: 1 })}%`;
  return pct < 0 ? `−${text}` : `+${text}`;
}

function Change({ current, previous }: { current: number; previous: number }) {
  const text = changeText(current, previous);
  if (text === null) {
    return <span className="text-xs text-muted-foreground">Belum ada pembanding</span>;
  }
  const down = text.startsWith("−");
  const Arrow = down ? ArrowDownRight : ArrowUpRight;
  return (
    <span className="inline-flex flex-wrap items-center gap-1 text-xs">
      <span
        className={cn(
          "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-medium",
          down
            ? "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
            : "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
        )}
      >
        <Arrow className="size-3" aria-hidden />
        {text}
      </span>
      <span className="text-muted-foreground">vs periode sama bulan lalu</span>
    </span>
  );
}

function Kpi({
  id,
  label,
  value,
  icon: Icon,
  tone,
  children,
}: {
  id: string;
  label: string;
  value: string;
  icon: LucideIcon;
  tone: string;
  children?: React.ReactNode;
}) {
  return (
    <div data-testid={`tile-${id}`} className={cn(CARD, "space-y-2 p-4 md:p-5")}>
      <div className="flex items-center gap-2">
        <span className={cn("inline-flex size-8 items-center justify-center rounded-lg", tone)}>
          <Icon className="size-4" aria-hidden />
        </span>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
      <p className="text-2xl font-semibold tracking-tight break-words tabular-nums md:text-3xl">
        {value}
      </p>
      {children}
    </div>
  );
}

function Kpis({ data }: { data: Dashboard }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-3">
      <Kpi
        id="revenue_month"
        label="Pendapatan bulan ini"
        value={formatRupiah(data.revenue_month)}
        icon={Wallet}
        tone="bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
      >
        <Change current={data.revenue_month} previous={data.revenue_prev_month} />
      </Kpi>
      <Kpi
        id="orders_month"
        label="Pesanan bulan ini"
        value={formatCount(data.orders_month)}
        icon={ShoppingBag}
        tone="bg-primary/10 text-primary"
      >
        <Change current={data.orders_month} previous={data.orders_prev_month} />
      </Kpi>
      <Kpi
        id="orders_today"
        label="Pesanan hari ini"
        value={formatCount(data.orders_today)}
        icon={Clock}
        tone="bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300"
      />
    </div>
  );
}

// ── Grafik dan channel ─────────────────────────────────────────────────────

const DAY_LABEL = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const dayLabel = (date: string) => DAY_LABEL.format(new Date(`${date}T00:00:00Z`));

/** Short rupiah for chart ticks: 1.250.000 → "1,3jt", 150.000 → "150rb" (no space: recharts wraps tick text at spaces). */
function shortRupiah(n: number): string {
  if (Math.abs(n) >= 1_000_000)
    return `${formatIndonesianNumber(n / 1_000_000, { maximumFractionDigits: 1 })}jt`;
  if (Math.abs(n) >= 1_000) return `${formatIndonesianNumber(Math.round(n / 1_000))}rb`;
  return formatIndonesianNumber(n);
}

function RevenueTrend({ data }: { data: Dashboard }) {
  const timezone = useShopTimezone();
  const rows = data.revenue_daily.map((d) => ({ day: dayLabel(d.date), amount: d.amount }));
  const total = data.revenue_daily.reduce((s, d) => s + d.amount, 0);
  return (
    <section aria-labelledby="trend-title" className={cn(CARD, "p-4 md:p-6 lg:col-span-2")}>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="trend-title" className="text-base font-semibold">
            Pendapatan 30 hari
          </h2>
          <p className="text-xs text-muted-foreground">
            Penjualan bersih diskon, per hari ({TIMEZONE_LABELS[timezone]})
          </p>
        </div>
        <p className="text-lg font-semibold tabular-nums">{formatRupiah(total)}</p>
      </div>
      <div className="mt-4 h-64">
        <TrendLineChart
          className="h-full"
          data={rows}
          xKey="day"
          series={[{ key: "amount", label: "Pendapatan", color: "var(--color-primary)" }]}
          valueFormatter={formatRupiah}
          yTickFormatter={shortRupiah}
          yMin={0}
          minHeight={200}
        />
      </div>
    </section>
  );
}

function RevenueByChannel({ data }: { data: Dashboard }) {
  return (
    <section className={cn(CARD, "p-4 md:p-6")}>
      <h2 className="text-base font-semibold">Pendapatan per channel</h2>
      <p className="text-xs text-muted-foreground">Bulan ini</p>
      {data.revenue_by_channel.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">Belum ada pendapatan bulan ini</p>
      ) : (
        <ul aria-label="Pendapatan per channel" className="mt-3 divide-y">
          {data.revenue_by_channel.map((row) => {
            const share = data.revenue_month > 0 ? (row.amount / data.revenue_month) * 100 : 0;
            return (
              <li key={row.channel_type} className="space-y-2 py-3">
                <div className="flex items-center justify-between gap-3">
                  <ChannelBadge type={row.channel_type} />
                  <span className="font-medium tabular-nums">{formatRupiah(row.amount)}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${Math.min(100, Math.max(0, share))}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

// ── Daftar ─────────────────────────────────────────────────────────────────

function RecentOrders({ data }: { data: Dashboard }) {
  return (
    <section aria-labelledby="recent-title" className={cn(CARD, "p-4 md:p-6")}>
      <div className="flex items-center justify-between gap-2">
        <h2 id="recent-title" className="text-base font-semibold">
          Pesanan terbaru
        </h2>
        <Link href="/pesanan" className="text-sm font-medium text-primary hover:underline">
          Lihat semua pesanan
        </Link>
      </div>
      {data.recent_orders.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">Belum ada pesanan</p>
      ) : (
        <ul className="mt-2 divide-y">
          {data.recent_orders.map((o) => (
            <li key={o.id}>
              <Link
                href={`/pesanan/${o.id}`}
                className="-mx-2 flex min-w-0 items-center gap-3 rounded-lg px-2 py-3 hover:bg-muted/50"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{o.number}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {o.buyer_name || "—"} · <LocalDateTime iso={o.created_at} />
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <span className="text-sm font-medium tabular-nums">{formatRupiah(o.total)}</span>
                  <OrderStatusLabel status={o.status} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function LowStock({ data }: { data: Dashboard }) {
  return (
    <section aria-labelledby="low-title" className={cn(CARD, "p-4 md:p-6")}>
      <div className="flex items-center justify-between gap-2">
        <h2 id="low-title" className="text-base font-semibold">
          Stok menipis
        </h2>
        <Link href="/stok" className="text-sm font-medium text-primary hover:underline">
          Lihat semua stok
        </Link>
      </div>
      {data.low_stock.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">Semua stok aman</p>
      ) : (
        <ul className="mt-2 divide-y">
          {data.low_stock.map((v) => (
            <li key={`${v.product_id}-${v.sku}`}>
              <Link
                href={`/produk/${v.product_id}`}
                className="-mx-2 flex min-w-0 items-center gap-3 rounded-lg px-2 py-3 hover:bg-muted/50"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{v.product_name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{v.sku}</span>
                </span>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
                    v.available === 0
                      ? "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
                      : "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200"
                  )}
                >
                  {v.available === 0 ? "Habis" : `Sisa ${formatCount(v.available)}`}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ── Halaman ────────────────────────────────────────────────────────────────

function DashboardSkeleton() {
  return (
    <div data-testid="dashboard-skeleton" className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        {TODOS.map((t) => (
          <Skeleton key={t.key} className="h-20 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-32 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-2xl" />
    </div>
  );
}

export function DashboardPage() {
  const canViewOrders = useCan("shop.order:view");
  const { data, isLoading, isError, refetch } = useDashboard(canViewOrders);

  let body: React.ReactNode;
  if (!canViewOrders) {
    body = (
      <p className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">
        Ringkasan toko hanya untuk staf yang mengelola pesanan
      </p>
    );
  } else if (isLoading) {
    body = <DashboardSkeleton />;
  } else if (isError || !data) {
    body = (
      <div className="space-y-3 py-6 text-center">
        <TableEmptyState message="Gagal memuat ringkasan" />
        <Button variant="outline" className="min-h-10" onClick={() => refetch()}>
          Coba lagi
        </Button>
      </div>
    );
  } else {
    body = (
      <div className="space-y-6 md:space-y-8">
        <TodoSection data={data} />
        <Kpis data={data} />
        <div className="grid gap-4 lg:grid-cols-3">
          <RevenueTrend data={data} />
          <RevenueByChannel data={data} />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <RecentOrders data={data} />
          <LowStock data={data} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      <PageHeader title="Dashboard" subtitle="Ringkasan toko Anda hari ini" linkComponent={Link} />
      <RefundConsentNotice />
      {body}
    </div>
  );
}

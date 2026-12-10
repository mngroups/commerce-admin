"use client";

import { useCan } from "@mono/auth/react";
import { Button, PageHeader, Skeleton, TableEmptyState } from "@mono/ui";
import { cn } from "@mono/utils";
import { Clock, type LucideIcon, ShoppingBag, Truck, Wallet } from "lucide-react";
import Link from "next/link";

import { ChannelBadge } from "@/components/channel-badge";
import { formatRupiah } from "@/lib/money";

import { useDashboard } from "../hooks/use-dashboard";
import type { Dashboard } from "../schema";

type Tile = {
  key: "orders_today" | "awaiting_payment" | "ready_to_ship" | "revenue_month";
  label: string;
  icon: LucideIcon;
  tone: string;
  href?: string;
  money?: boolean;
};

const TILES: Tile[] = [
  {
    key: "orders_today",
    label: "Pesanan hari ini",
    icon: ShoppingBag,
    tone: "bg-primary/10 text-primary",
  },
  {
    key: "awaiting_payment",
    label: "Menunggu pembayaran",
    icon: Clock,
    tone: "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
    href: "/pesanan?status=pending_payment",
  },
  {
    key: "ready_to_ship",
    label: "Siap dikirim",
    icon: Truck,
    tone: "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300",
    href: "/pesanan?status=paid",
  },
  {
    key: "revenue_month",
    label: "Pendapatan bulan ini",
    icon: Wallet,
    tone: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
    money: true,
  },
];

const TILE_CLASS = "block min-w-0 rounded-2xl border bg-card p-4 shadow-xs md:p-5";

function TileBody({ tile, value }: { tile: Tile; value: number }) {
  const Icon = tile.icon;
  return (
    <>
      <span className={cn("inline-flex size-9 items-center justify-center rounded-xl", tile.tone)}>
        <Icon className="size-5" aria-hidden />
      </span>
      <p className="mt-3 text-sm text-muted-foreground">{tile.label}</p>
      <p className="mt-1 text-xl font-semibold break-words md:text-2xl">
        {tile.money ? formatRupiah(value) : value}
      </p>
    </>
  );
}

function Tiles({ data }: { data: Dashboard }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
      {TILES.map((tile) =>
        tile.href ? (
          <Link
            key={tile.key}
            href={tile.href}
            data-testid={`tile-${tile.key}`}
            className={cn(TILE_CLASS, "transition-colors hover:border-primary/40")}
          >
            <TileBody tile={tile} value={data[tile.key]} />
          </Link>
        ) : (
          <div key={tile.key} data-testid={`tile-${tile.key}`} className={TILE_CLASS}>
            <TileBody tile={tile} value={data[tile.key]} />
          </div>
        )
      )}
    </div>
  );
}

function RevenueByChannel({ data }: { data: Dashboard }) {
  return (
    <section className="rounded-2xl border bg-card p-4 shadow-xs md:p-6">
      <h2 className="text-base font-semibold">Pendapatan per channel</h2>
      {data.revenue_by_channel.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">Belum ada pendapatan bulan ini</p>
      ) : (
        <ul aria-label="Pendapatan per channel" className="mt-3 divide-y">
          {data.revenue_by_channel.map((row) => (
            <li key={row.channel_type} className="flex items-center justify-between gap-3 py-3">
              <ChannelBadge type={row.channel_type} />
              <span className="font-medium">{formatRupiah(row.amount)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function DashboardSkeleton() {
  return (
    <div data-testid="dashboard-skeleton" className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {TILES.map((tile) => (
          <Skeleton key={tile.key} className="h-32 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-40 rounded-2xl" />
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
      <div className="space-y-6">
        <Tiles data={data} />
        <RevenueByChannel data={data} />
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      <PageHeader title="Dashboard" subtitle="Ringkasan toko Anda hari ini" linkComponent={Link} />
      {body}
    </div>
  );
}

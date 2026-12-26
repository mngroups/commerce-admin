"use client";

import { useIsMobile } from "@mono/hooks";
import {
  DataTable,
  MobileCardList,
  PageHeader,
  StatusLabel,
  type TableColumn,
  TableSkeleton,
} from "@mono/ui";
import Link from "next/link";
import type { ReactNode } from "react";

import { DetailButton } from "@/components/detail-button";
import { ListEmpty, ListError } from "@/components/list-states";
import { usePlans } from "@/features/platform-shops/hooks/use-platform-shop";
import { formatCount } from "@/lib/format";
import { formatRupiah } from "@/lib/money";

import type { PlanView } from "../schema";

const priceText = (amount: number | null, from: boolean) => {
  if (amount === null) return "Di proposal";
  return from ? `mulai ${formatRupiah(amount)}` : formatRupiah(amount);
};

const detail = (p: PlanView) => <DetailButton href={`/platform/paket/${p.code}`} label={p.name} />;

const saleStatus = (p: PlanView) => (
  <StatusLabel tone={p.active ? "success" : "default"}>
    {p.active ? "Dijual" : "Tidak dijual"}
  </StatusLabel>
);

function Name({ plan }: { plan: PlanView }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <span className="font-medium break-words text-foreground">{plan.name}</span>
      {plan.recommended && <StatusLabel tone="info">Direkomendasikan</StatusLabel>}
    </div>
  );
}

const COLUMNS: TableColumn<PlanView>[] = [
  { id: "name", header: "Paket", minWidth: 220, cell: (p) => <Name plan={p} /> },
  {
    id: "monthly",
    header: "Bulanan",
    horizontalAlign: "right",
    cell: (p) => priceText(p.monthly_price, p.price_from),
  },
  {
    id: "annual",
    header: "Tahunan",
    horizontalAlign: "right",
    cell: (p) => priceText(p.annual_price, p.price_from),
  },
  {
    id: "setup",
    header: "Setup",
    horizontalAlign: "right",
    cell: (p) => priceText(p.setup_price, p.setup_from),
  },
  {
    id: "shops",
    header: "Toko",
    horizontalAlign: "right",
    cell: (p) => formatCount(p.shop_count),
  },
  { id: "active", header: "Dijual", cell: saleStatus },
  { id: "actions", header: "Aksi", horizontalAlign: "right", cell: detail },
];

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right font-medium break-words">{children}</dd>
    </div>
  );
}

function PlanCard({ plan: p }: { plan: PlanView }) {
  return (
    <article className="min-w-0 overflow-hidden rounded-2xl border bg-card shadow-xs">
      <div className="min-w-0 space-y-3 p-4">
        <div className="flex min-w-0 items-start justify-between gap-2">
          <Name plan={p} />
          {saleStatus(p)}
        </div>
        <dl className="space-y-1 text-sm">
          <Line label="Bulanan">{priceText(p.monthly_price, p.price_from)}</Line>
          <Line label="Tahunan">{priceText(p.annual_price, p.price_from)}</Line>
          <Line label="Setup">{priceText(p.setup_price, p.setup_from)}</Line>
          <Line label="Toko">{formatCount(p.shop_count)}</Line>
        </dl>
      </div>
      <div className="flex justify-end border-t bg-muted/30 px-4 py-2.5">{detail(p)}</div>
    </article>
  );
}

/** MN operators: what each plan costs and who is on it. */
export function PlansPage() {
  const isMobile = useIsMobile();
  const { data, isLoading, isError, refetch } = usePlans();
  const items = data ?? [];

  let body: ReactNode;
  if (isLoading) body = <TableSkeleton rows={3} />;
  else if (isError) body = <ListError message="Gagal memuat paket" onRetry={() => refetch()} />;
  else if (items.length === 0) body = <ListEmpty message="Belum ada paket" />;
  else if (isMobile)
    body = (
      <MobileCardList
        items={items}
        keyOf={(p) => p.code}
        renderCard={(p) => <PlanCard plan={p} />}
      />
    );
  else body = <DataTable columns={COLUMNS} data={items} freezeRightColCount={1} />;

  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      <PageHeader
        title="Paket & harga"
        subtitle="Harga, batas, dan fitur paket Omza"
        linkComponent={Link}
      />
      {body}
    </div>
  );
}

"use client";

import { useIsMobile } from "@mono/hooks";
import {
  DataTable,
  InfoNote,
  MobileCardList,
  PageHeader,
  Skeleton,
  type TableColumn,
  TableSkeleton,
} from "@mono/ui";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { DetailButton } from "@/components/detail-button";
import { ListEmpty, ListError } from "@/components/list-states";
import { LocalDate } from "@/components/local-time";
import { formatRupiah } from "@/lib/money";
import { readPage, writeParams } from "@/lib/url-params";

import { useCatalog, usePurchases } from "../hooks/use-addons";
import type { Addon, Purchase } from "../schema";
import { PurchaseStatusLabel } from "./purchase-status";

const PAGE_SIZE = 20;
const purchaseHref = (p: Purchase) => `/add-ons/pembelian/${p.id}`;

function AddonCard({ addon }: { addon: Addon }) {
  return (
    <article className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl border bg-card p-4 shadow-xs md:p-6">
      <div className="min-w-0 space-y-2">
        <h2 className="text-base font-semibold">{addon.name}</h2>
        <p className="text-sm text-muted-foreground">{addon.summary}</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-lg font-semibold">{formatRupiah(addon.price)}</p>
        <DetailButton href={`/add-ons/${addon.code}`} label={addon.name} />
      </div>
    </article>
  );
}

const columns: TableColumn<Purchase>[] = [
  {
    id: "addon",
    header: "Add-on",
    minWidth: 180,
    cell: (p) => <span className="font-medium text-foreground">{p.addon_name}</span>,
  },
  { id: "date", header: "Tanggal", cell: (p) => <LocalDate iso={p.created_at} /> },
  { id: "status", header: "Status", cell: (p) => <PurchaseStatusLabel status={p.status} /> },
  { id: "total", header: "Total", horizontalAlign: "right", cell: (p) => formatRupiah(p.price) },
  {
    id: "actions",
    header: "Aksi",
    horizontalAlign: "right",
    cell: (p) => <DetailButton href={purchaseHref(p)} label={p.addon_name} />,
  },
];

function PurchaseCard({ purchase: p }: { purchase: Purchase }) {
  return (
    <article className="min-w-0 overflow-hidden rounded-2xl border bg-card shadow-xs">
      <div className="min-w-0 space-y-2 p-4">
        <div className="flex min-w-0 items-start justify-between gap-2">
          <p className="min-w-0 font-semibold">{p.addon_name}</p>
          <PurchaseStatusLabel status={p.status} />
        </div>
        <p className="text-sm font-medium">{formatRupiah(p.price)}</p>
        <p className="text-xs text-muted-foreground">
          <LocalDate iso={p.created_at} />
        </p>
      </div>
      <div className="flex justify-end border-t bg-muted/30 px-4 py-2.5">
        <DetailButton href={purchaseHref(p)} label={p.addon_name} />
      </div>
    </article>
  );
}

function Catalog() {
  const { data, isLoading, isError, refetch } = useCatalog();
  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2" data-testid="addon-catalog-skeleton">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }
  if (isError || !data)
    return <ListError message="Gagal memuat add-on" onRetry={() => refetch()} />;
  return (
    <div className="space-y-4">
      {!data.buyable && data.blocked_reason && (
        <InfoNote type="warning" description={data.blocked_reason} />
      )}
      {data.items.length === 0 ? (
        <ListEmpty message="Belum ada add-on yang dijual" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.items.map((a) => (
            <AddonCard key={a.id} addon={a} />
          ))}
        </div>
      )}
    </div>
  );
}

function History() {
  const isMobile = useIsMobile();
  const page = readPage(useSearchParams());
  const { data, isLoading, isError, refetch } = usePurchases({ page, page_size: PAGE_SIZE });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const onPage = (next: number) => writeParams({ page: next });

  if (isLoading) return <TableSkeleton rows={3} />;
  if (isError) return <ListError message="Gagal memuat pembelian" onRetry={() => refetch()} />;
  if (items.length === 0) return <ListEmpty message="Belum ada pembelian" />;
  if (isMobile) {
    return (
      <MobileCardList
        items={items}
        keyOf={(p) => p.id}
        renderCard={(p) => <PurchaseCard purchase={p} />}
        pagination={{ total, page, pageSize: PAGE_SIZE, onChange: onPage }}
      />
    );
  }
  return (
    <DataTable
      columns={columns}
      data={items}
      freezeRightColCount={1}
      pagination={{ total, current: page, pageSize: PAGE_SIZE, onChange: onPage }}
    />
  );
}

/** The seller's add-on catalog, then what the shop bought. */
export function AddonsPage() {
  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      <PageHeader
        title="Add-ons"
        subtitle="Jasa dari tim Omza untuk toko Anda. Dibayar di depan, dikerjakan setelah lunas."
        linkComponent={Link}
      />
      <Catalog />
      <section className="space-y-4">
        <h2 className="text-base font-semibold">Riwayat pembelian</h2>
        <History />
      </section>
    </div>
  );
}

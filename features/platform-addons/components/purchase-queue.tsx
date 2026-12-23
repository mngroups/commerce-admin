"use client";

import { useIsMobile } from "@mono/hooks";
import {
  DataTable,
  FloatingSelect,
  Form,
  MobileCardList,
  type TableColumn,
  TableSkeleton,
} from "@mono/ui";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { DetailButton } from "@/components/detail-button";
import { ListEmpty, ListError } from "@/components/list-states";
import { LocalDate } from "@/components/local-time";
import { PurchaseStatusLabel } from "@/features/addons/components/purchase-status";
import { formatRupiah } from "@/lib/money";
import { readPage, writeParams } from "@/lib/url-params";

import { useQueue } from "../hooks/use-platform-addons";
import { DEFAULT_QUEUE_FILTER, QUEUE_FILTERS, type QueueRow } from "../schema";

const PAGE_SIZE = 20;
const hrefOf = (p: QueueRow) => `/platform/add-ons/${p.id}`;
const labelOf = (p: QueueRow) => `${p.addon_name} ${p.shop_name}`;
const paidText = (p: QueueRow) => (p.paid_at ? <LocalDate iso={p.paid_at} /> : "–");

const COLUMNS: TableColumn<QueueRow>[] = [
  {
    id: "shop",
    header: "Toko",
    minWidth: 180,
    cell: (p) => <span className="font-medium break-words text-foreground">{p.shop_name}</span>,
  },
  { id: "addon", header: "Add-on", minWidth: 180, cell: (p) => p.addon_name },
  { id: "paid", header: "Dibayar", cell: paidText },
  { id: "status", header: "Status", cell: (p) => <PurchaseStatusLabel status={p.status} /> },
  {
    id: "actions",
    header: "Aksi",
    horizontalAlign: "right",
    cell: (p) => <DetailButton href={hrefOf(p)} label={labelOf(p)} />,
  },
];

function QueueCard({ purchase: p }: { purchase: QueueRow }) {
  return (
    <article className="min-w-0 overflow-hidden rounded-2xl border bg-card shadow-xs">
      <div className="min-w-0 space-y-2 p-4">
        <div className="flex min-w-0 items-start justify-between gap-2">
          <p className="min-w-0 font-semibold break-words">{p.shop_name}</p>
          <PurchaseStatusLabel status={p.status} />
        </div>
        <p className="text-sm font-medium">{p.addon_name}</p>
        <p className="text-xs text-muted-foreground">
          {formatRupiah(p.price)} · dibayar {paidText(p)}
        </p>
      </div>
      <div className="flex justify-end border-t bg-muted/30 px-4 py-2.5">
        <DetailButton href={hrefOf(p)} label={labelOf(p)} />
      </div>
    </article>
  );
}

function StatusFilter({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const form = useForm<{ status: string }>({ defaultValues: { status: value } });
  const picked = form.watch("status");
  useEffect(() => {
    if (picked !== value) onChange(picked);
  }, [picked, value, onChange]);
  return (
    <Form {...form}>
      <div className="w-full md:w-64">
        <FloatingSelect
          control={form.control}
          name="status"
          label="Status"
          options={QUEUE_FILTERS}
        />
      </div>
    </Form>
  );
}

const statusParam = (value: string | null) =>
  QUEUE_FILTERS.some((f) => f.value === value) ? (value as string) : DEFAULT_QUEUE_FILTER;

/** Paid orders waiting on the team, oldest paid first (the API's order). */
export function PurchaseQueue() {
  const isMobile = useIsMobile();
  const search = useSearchParams();
  const page = readPage(search);
  const status = statusParam(search.get("status"));
  const { data, isLoading, isError, refetch } = useQueue({ page, page_size: PAGE_SIZE, status });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const onPage = (next: number) => writeParams({ page: next });

  let body: React.ReactNode;
  if (isLoading) body = <TableSkeleton rows={6} />;
  else if (isError)
    body = <ListError message="Gagal memuat pesanan add-on" onRetry={() => refetch()} />;
  else if (items.length === 0) body = <ListEmpty message="Tidak ada pesanan add-on" />;
  else if (isMobile)
    body = (
      <MobileCardList
        items={items}
        keyOf={(p) => p.id}
        renderCard={(p) => <QueueCard purchase={p} />}
        pagination={{ total, page, pageSize: PAGE_SIZE, onChange: onPage }}
      />
    );
  else
    body = (
      <DataTable
        columns={COLUMNS}
        data={items}
        freezeRightColCount={1}
        pagination={{ total, current: page, pageSize: PAGE_SIZE, onChange: onPage }}
      />
    );

  return (
    <div className="min-w-0 space-y-4">
      <StatusFilter
        value={status}
        onChange={(next) =>
          writeParams({ status: next === DEFAULT_QUEUE_FILTER ? undefined : next, page: undefined })
        }
      />
      {body}
    </div>
  );
}

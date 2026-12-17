"use client";

import { ORDER_STATUSES } from "@mono/commerce";
import { useIsMobile } from "@mono/hooks";
import {
  Button,
  DataTable,
  MobileCardList,
  PageHeader,
  type TableColumn,
  TableSkeleton,
} from "@mono/ui";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { z } from "zod";

import { ChannelBadge } from "@/components/channel-badge";
import { CodBadge } from "@/components/cod-badge";
import { DetailButton } from "@/components/detail-button";
import { ListEmpty, ListError } from "@/components/list-states";
import { OrderStatusLabel } from "@/components/order-status-label";
import { useDashboard } from "@/features/dashboard/hooks/use-dashboard";
import { formatDateTime } from "@/lib/format";
import { formatRupiah } from "@/lib/money";
import { readPage, writeParams } from "@/lib/url-params";

import { useOrders } from "../hooks/use-orders";
import type { OrderListItem } from "../schema";
import { OrderFilters } from "./order-filters";
import { OrderStatusTabs } from "./order-status-tabs";

const PAGE_SIZE = 20;
const statusParam = z.enum(ORDER_STATUSES);

const detailButton = (o: OrderListItem) => (
  <DetailButton href={`/pesanan/${o.id}`} label={o.number} />
);

const COLUMNS: TableColumn<OrderListItem>[] = [
  {
    id: "number",
    header: "Nomor",
    minWidth: 180,
    cell: (o) => <span className="font-medium break-all text-foreground">{o.number}</span>,
  },
  { id: "date", header: "Tanggal", minWidth: 150, cell: (o) => formatDateTime(o.created_at) },
  {
    id: "buyer",
    header: "Pembeli",
    minWidth: 180,
    cell: (o) => <span className="break-words">{o.buyer_name}</span>,
  },
  { id: "channel", header: "Channel", cell: (o) => <ChannelBadge type={o.channel.type} /> },
  { id: "total", header: "Total", horizontalAlign: "right", cell: (o) => formatRupiah(o.total) },
  {
    id: "status",
    header: "Status",
    cell: (o) => (
      <span className="inline-flex flex-wrap items-center gap-1.5">
        <OrderStatusLabel status={o.status} />
        <CodBadge method={o.payment_method} />
      </span>
    ),
  },
  { id: "actions", header: "Aksi", horizontalAlign: "right", cell: detailButton },
];

function OrderCard({ order: o }: { order: OrderListItem }) {
  return (
    <article className="min-w-0 overflow-hidden rounded-2xl border bg-card shadow-xs">
      <div className="min-w-0 space-y-2 p-4">
        <div className="flex min-w-0 items-start justify-between gap-2">
          <p className="min-w-0 font-semibold break-all">{o.number}</p>
          <OrderStatusLabel status={o.status} />
        </div>
        <p className="min-w-0 text-sm break-words">{o.buyer_name}</p>
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <ChannelBadge type={o.channel.type} />
          <CodBadge method={o.payment_method} />
          <span>{formatDateTime(o.created_at)}</span>
        </div>
        <p className="text-sm font-medium">{formatRupiah(o.total)}</p>
      </div>
      <div className="flex justify-end border-t bg-muted/30 px-4 py-2.5">{detailButton(o)}</div>
    </article>
  );
}

function parseFilters(params: URLSearchParams) {
  return {
    page: readPage(params),
    search: params.get("search") ?? "",
    status: statusParam.safeParse(params.get("status")).data,
    channel_id: params.get("channel_id") || undefined,
  };
}

export function OrdersPage() {
  const isMobile = useIsMobile();
  // The dashboard's count: one query the dashboard already keeps warm.
  const toConfirm = useDashboard(true).data?.awaiting_confirmation ?? 0;
  const { page, search, status, channel_id } = parseFilters(useSearchParams());
  const { data, isLoading, isError, refetch } = useOrders({
    page,
    page_size: PAGE_SIZE,
    ...(status && { status }),
    ...(channel_id && { channel_id }),
    ...(search && { search }),
  });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const hasFilters = Boolean(search || status || channel_id);

  const onFilterChange = useCallback(
    (patch: Record<string, string | undefined>) => writeParams({ ...patch, page: undefined }),
    []
  );
  const onPage = (next: number) => writeParams({ page: next });

  let body: React.ReactNode;
  if (isLoading) {
    body = (
      <div data-testid="order-list-skeleton">
        <TableSkeleton rows={PAGE_SIZE} />
      </div>
    );
  } else if (isError) {
    body = <ListError message="Gagal memuat pesanan" onRetry={() => refetch()} />;
  } else if (items.length === 0 && hasFilters) {
    body = (
      <ListEmpty message="Tidak ada pesanan yang cocok dengan filter" search={search}>
        <Button
          variant="outline"
          className="min-h-10"
          onClick={() =>
            writeParams({
              search: undefined,
              status: undefined,
              channel_id: undefined,
              page: undefined,
            })
          }
        >
          Hapus filter
        </Button>
      </ListEmpty>
    );
  } else if (items.length === 0) {
    body = <ListEmpty message="Belum ada pesanan" />;
  } else if (isMobile) {
    body = (
      <MobileCardList
        items={items}
        keyOf={(o) => o.id}
        renderCard={(o) => <OrderCard order={o} />}
        pagination={{ total, page, pageSize: PAGE_SIZE, onChange: onPage }}
      />
    );
  } else {
    body = (
      <DataTable
        columns={COLUMNS}
        data={items}
        freezeRightColCount={1}
        pagination={{ total, current: page, pageSize: PAGE_SIZE, onChange: onPage }}
      />
    );
  }

  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      <PageHeader title="Pesanan" subtitle="Pesanan dari semua channel" linkComponent={Link} />
      <div className="min-w-0 space-y-4">
        <OrderStatusTabs
          status={status}
          toConfirm={toConfirm}
          onChange={(next) => onFilterChange({ status: next })}
        />
        <OrderFilters search={search} channelId={channel_id} onChange={onFilterChange} />
      </div>
      {body}
    </div>
  );
}

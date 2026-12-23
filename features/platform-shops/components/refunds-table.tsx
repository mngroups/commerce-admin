"use client";

import { useIsMobile } from "@mono/hooks";
import {
  Button,
  DataTable,
  MobileCardList,
  StatusLabel,
  type TableColumn,
  TableSkeleton,
} from "@mono/ui";
import { Eye } from "lucide-react";
import { useState } from "react";

import { ListEmpty, ListError } from "@/components/list-states";
import { SettingsCard } from "@/features/shop/components/settings-card";
import { formatDate } from "@/lib/format";
import { formatRupiah } from "@/lib/money";
import { PLATFORM_TIMEZONE } from "@/lib/timezone";

import { useShopRefunds } from "../hooks/use-protection";
import type { ShopRefund } from "../protection-schema";
import { RefundDetailModal } from "./refund-detail-modal";
import { REFUND_LABEL, REFUND_TONE } from "./refund-labels";

const PAGE_SIZE = 10;

type Open = (refund: ShopRefund) => void;

function DetailAction({ refund, onOpen }: { refund: ShopRefund; onOpen: Open }) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="min-h-10 shrink-0"
      aria-label={`Lihat detail refund ${refund.order_number}`}
      onClick={() => onOpen(refund)}
    >
      <Eye />
      Lihat detail
    </Button>
  );
}

const columns = (onOpen: Open): TableColumn<ShopRefund>[] => [
  {
    id: "order",
    header: "Pesanan",
    minWidth: 140,
    cell: (r) => <span className="font-medium break-all text-foreground">{r.order_number}</span>,
  },
  { id: "amount", header: "Jumlah", cell: (r) => formatRupiah(r.amount) },
  {
    id: "status",
    header: "Status",
    cell: (r) => <StatusLabel tone={REFUND_TONE[r.status]}>{REFUND_LABEL[r.status]}</StatusLabel>,
  },
  { id: "created", header: "Diminta", cell: (r) => formatDate(r.created_at, PLATFORM_TIMEZONE) },
  {
    id: "actions",
    header: "Aksi",
    cell: (r) => <DetailAction refund={r} onOpen={onOpen} />,
  },
];

function RefundCard({ refund: r, onOpen }: { refund: ShopRefund; onOpen: Open }) {
  return (
    <article className="min-w-0 space-y-1.5 rounded-2xl border bg-card p-4 shadow-xs">
      <div className="flex min-w-0 items-start justify-between gap-2">
        <p className="min-w-0 font-semibold break-all">{r.order_number}</p>
        <StatusLabel tone={REFUND_TONE[r.status]}>{REFUND_LABEL[r.status]}</StatusLabel>
      </div>
      <p className="text-sm">{formatRupiah(r.amount)}</p>
      <p className="text-xs text-muted-foreground">
        Diminta {formatDate(r.created_at, PLATFORM_TIMEZONE)}
      </p>
      <div className="flex justify-end pt-1">
        <DetailAction refund={r} onOpen={onOpen} />
      </div>
    </article>
  );
}

/** The shop's refunds to buyers; a row opens its detail. */
export function RefundsTable({ shopId }: { shopId: string }) {
  const isMobile = useIsMobile();
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<ShopRefund | null>(null);
  const { data, isLoading, isError, refetch } = useShopRefunds(shopId, {
    page,
    page_size: PAGE_SIZE,
  });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;

  let body: React.ReactNode;
  if (isLoading) {
    body = (
      <div data-testid="refunds-skeleton">
        <TableSkeleton rows={4} />
      </div>
    );
  } else if (isError) {
    body = <ListError message="Gagal memuat refund" onRetry={() => refetch()} />;
  } else if (items.length === 0) {
    body = <ListEmpty message="Belum ada refund" />;
  } else if (isMobile) {
    body = (
      <MobileCardList
        items={items}
        keyOf={(r) => r.id}
        renderCard={(r) => <RefundCard refund={r} onOpen={setOpen} />}
        pagination={{ total, page, pageSize: PAGE_SIZE, onChange: setPage }}
      />
    );
  } else {
    body = (
      <DataTable
        columns={columns(setOpen)}
        data={items}
        pagination={{ total, current: page, pageSize: PAGE_SIZE, onChange: setPage }}
      />
    );
  }

  return (
    <SettingsCard
      id="refunds-title"
      title="Refund pembeli"
      description="Dana yang dikembalikan ke pembeli saat pesanan dibatalkan."
    >
      {body}
      <RefundDetailModal shopId={shopId} refund={open} onClose={() => setOpen(null)} />
    </SettingsCard>
  );
}

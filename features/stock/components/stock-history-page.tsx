"use client";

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
import { ChannelBadge } from "@/components/channel-badge";
import { ListEmpty, ListError } from "@/components/list-states";
import { LocalDateTime } from "@/components/local-time";
import { useMovements } from "@/features/products/hooks/use-products";
import type { StockMovement } from "@/features/products/schema";
import { useChannels } from "@/features/shop/hooks/use-channels";
import type { Channel } from "@/features/shop/schema";
import { readPage, writeParams } from "@/lib/url-params";

import { MOVEMENT_LABEL, signedQty } from "../movement";

const PAGE_SIZE = 20;

function ChannelCell({ id, channels }: { id: string | null; channels: Channel[] }) {
  const channel = channels.find((c) => c.id === id);
  return channel ? <ChannelBadge type={channel.type} /> : <span>—</span>;
}

function columns(channels: Channel[]): TableColumn<StockMovement>[] {
  return [
    {
      id: "time",
      header: "Waktu",
      minWidth: 160,
      cell: (m) => <LocalDateTime iso={m.created_at} />,
    },
    { id: "type", header: "Jenis", cell: (m) => MOVEMENT_LABEL[m.type] },
    {
      id: "qty",
      header: "Jumlah",
      horizontalAlign: "right",
      cell: (m) => <span className="font-medium tabular-nums">{signedQty(m.type, m.qty)}</span>,
    },
    {
      id: "channel",
      header: "Channel",
      cell: (m) => <ChannelCell id={m.channel_id} channels={channels} />,
    },
    { id: "actor", header: "Oleh", cell: (m) => m.actor },
    {
      id: "note",
      header: "Catatan",
      minWidth: 200,
      cell: (m) => <span className="break-words">{m.note}</span>,
    },
  ];
}

function MovementCard({ movement: m, channels }: { movement: StockMovement; channels: Channel[] }) {
  return (
    <article className="min-w-0 space-y-1 rounded-2xl border bg-card p-4 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium">{MOVEMENT_LABEL[m.type]}</span>
        <span className="font-semibold tabular-nums">{signedQty(m.type, m.qty)}</span>
      </div>
      <p className="text-xs text-muted-foreground">
        <LocalDateTime iso={m.created_at} /> · {m.actor}
      </p>
      <ChannelCell id={m.channel_id} channels={channels} />
      {m.note && <p className="text-sm break-words">{m.note}</p>}
    </article>
  );
}

/** Every stock movement of the shop, or of one variant (`?variant_id=`). */
export function StockHistoryPage() {
  const isMobile = useIsMobile();
  const params = useSearchParams();
  const page = readPage(params);
  const variantId = params.get("variant_id") || undefined;
  const channels = useChannels().data ?? [];
  const { data, isLoading, isError, refetch } = useMovements({
    page,
    page_size: PAGE_SIZE,
    ...(variantId && { variant_id: variantId }),
  });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const onPage = (next: number) => writeParams({ page: next });

  let body: React.ReactNode;
  if (isLoading) body = <TableSkeleton rows={PAGE_SIZE} />;
  else if (isError)
    body = <ListError message="Gagal memuat riwayat stok" onRetry={() => refetch()} />;
  else if (items.length === 0) body = <ListEmpty message="Belum ada pergerakan stok" />;
  else if (isMobile) {
    body = (
      <MobileCardList
        items={items}
        keyOf={(m) => m.id}
        renderCard={(m) => <MovementCard movement={m} channels={channels} />}
        pagination={{ total, page, pageSize: PAGE_SIZE, onChange: onPage }}
      />
    );
  } else {
    body = (
      <DataTable
        columns={columns(channels)}
        data={items}
        pagination={{ total, current: page, pageSize: PAGE_SIZE, onChange: onPage }}
      />
    );
  }

  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      <PageHeader
        title="Riwayat stok"
        subtitle="Setiap barang masuk, terjual, dan koreksi"
        linkComponent={Link}
      />
      {variantId && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-muted/30 px-4 py-3 text-sm">
          <span>Menampilkan riwayat satu varian.</span>
          <Button
            variant="link"
            className="h-auto p-0"
            onClick={() => writeParams({ variant_id: undefined, page: undefined })}
          >
            Tampilkan semua varian
          </Button>
        </div>
      )}
      {body}
    </div>
  );
}

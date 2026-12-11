"use client";

import { useIsMobile } from "@mono/hooks";
import {
  Button,
  DataTable,
  MobileCardList,
  PageHeader,
  StatusLabel,
  type TableColumn,
} from "@mono/ui";
import { History, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { ListFilters } from "@/components/list-filters";
import { ListEmpty, ListError } from "@/components/list-states";
import { ProductListSkeleton } from "@/features/products/components/product-list-skeleton";
import { ProductThumb } from "@/features/products/components/product-thumb";
import {
  type AdjustTarget,
  StockAdjustModal,
} from "@/features/products/components/stock-adjust-modal";
import { variantLabel } from "@/features/products/variant-label";
import { formatCount } from "@/lib/format";
import { readPage, writeParams } from "@/lib/url-params";

import { useStockLevels } from "../hooks/use-stock";
import {
  LOW_STOCK_AT,
  STOCK_FILTER_LABEL,
  STOCK_FILTERS,
  type StockFilter,
  type StockLevelRow,
  stockFilterSchema,
} from "../schema";

const PAGE_SIZE = 20;

const EMPTY_FILTERED: Record<StockFilter, string> = {
  low: "Tidak ada stok yang menipis",
  out: "Tidak ada stok yang habis",
};

const toTarget = (r: StockLevelRow): AdjustTarget => ({
  id: r.variant_id,
  sku: r.sku,
  on_hand: r.on_hand,
});

/** "Habis" at 0 or below, "Menipis" up to LOW_STOCK_AT, nothing otherwise. */
function StockFlag({ row }: { row: StockLevelRow }) {
  if (!row.track_stock) return null;
  if (row.available <= 0) return <StatusLabel tone="danger">Habis</StatusLabel>;
  if (row.available <= LOW_STOCK_AT) return <StatusLabel tone="warning">Menipis</StatusLabel>;
  return null;
}

function Available({ row }: { row: StockLevelRow }) {
  if (!row.track_stock) {
    return <span className="text-sm text-muted-foreground">Tidak dilacak</span>;
  }
  return (
    <span className="block space-y-0.5 text-right">
      <span className="flex items-center justify-end gap-2">
        <StockFlag row={row} />
        <span className="font-semibold tabular-nums">{formatCount(row.available)}</span>
      </span>
      <span className="block text-xs text-muted-foreground tabular-nums">
        {`fisik ${formatCount(row.on_hand)}`}
      </span>
    </span>
  );
}

function ProductCell({ row }: { row: StockLevelRow }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <ProductThumb url={row.cover_url} />
      <span className="min-w-0 space-y-1">
        <span className="block font-medium break-words text-foreground">{row.product_name}</span>
        {row.product_status === "draft" && <StatusLabel>Draf</StatusLabel>}
      </span>
    </span>
  );
}

function Actions({ row, onAdjust }: { row: StockLevelRow; onAdjust: (r: StockLevelRow) => void }) {
  return (
    <span className="flex justify-end gap-2">
      {row.track_stock && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-10"
          aria-label={`Atur stok ${row.sku}`}
          onClick={() => onAdjust(row)}
        >
          <SlidersHorizontal />
          Atur stok
        </Button>
      )}
      <Button asChild variant="ghost" size="sm" className="min-h-10">
        <Link
          href={`/riwayat-stok?variant_id=${encodeURIComponent(row.variant_id)}`}
          aria-label={`Riwayat stok ${row.sku}`}
        >
          <History />
          Riwayat
        </Link>
      </Button>
    </span>
  );
}

const count = (n: number) => <span className="tabular-nums">{formatCount(n)}</span>;

function columns(onAdjust: (r: StockLevelRow) => void): TableColumn<StockLevelRow>[] {
  return [
    {
      id: "product",
      header: "Produk",
      minWidth: 180,
      cell: (r) => <ProductCell row={r} />,
    },
    {
      id: "variant",
      header: "Varian",
      minWidth: 160,
      cell: (r) => (
        <span className="block min-w-0 space-y-0.5">
          <span className="block break-words">{variantLabel(r)}</span>
          <span className="block font-mono text-xs break-all text-muted-foreground">{r.sku}</span>
        </span>
      ),
    },
    {
      id: "available",
      header: "Tersedia",
      horizontalAlign: "right",
      minWidth: 130,
      cell: (r) => <Available row={r} />,
    },
    {
      id: "reserved",
      header: "Dipesan",
      horizontalAlign: "right",
      cell: (r) => (r.track_stock ? count(r.reserved) : "–"),
    },
    {
      id: "actions",
      header: "Aksi",
      horizontalAlign: "right",
      cell: (r) => <Actions row={r} onAdjust={onAdjust} />,
    },
  ];
}

function StockCard({
  row,
  onAdjust,
}: {
  row: StockLevelRow;
  onAdjust: (r: StockLevelRow) => void;
}) {
  return (
    <article className="min-w-0 overflow-hidden rounded-2xl border bg-card shadow-xs">
      <div className="flex min-w-0 gap-3 p-4">
        <ProductThumb url={row.cover_url} className="size-14" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="min-w-0 leading-snug font-semibold break-words">{row.product_name}</p>
          <p className="text-sm break-words text-muted-foreground">{variantLabel(row)}</p>
          <p className="font-mono text-xs break-all text-muted-foreground">{row.sku}</p>
          <div className="flex flex-wrap items-center gap-1.5">
            {row.product_status === "draft" && <StatusLabel>Draf</StatusLabel>}
            <StockFlag row={row} />
          </div>
          {row.track_stock ? (
            <p className="text-sm">
              <span className="font-semibold">{`Tersedia ${formatCount(row.available)}`}</span>
              <span className="text-muted-foreground">
                {` · dipesan ${formatCount(row.reserved)} · fisik ${formatCount(row.on_hand)}`}
              </span>
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">Tidak dilacak</p>
          )}
        </div>
      </div>
      <div className="border-t bg-muted/30 px-4 py-2.5">
        <Actions row={row} onAdjust={onAdjust} />
      </div>
    </article>
  );
}

function parseFilters(params: URLSearchParams) {
  return {
    page: readPage(params),
    search: params.get("search") ?? "",
    filter: stockFilterSchema.safeParse(params.get("filter")).data,
  };
}

/** Every variant of every product, most urgent first, with "Atur stok" and its history. */
export function StockPage() {
  const isMobile = useIsMobile();
  const { page, search, filter } = parseFilters(useSearchParams());
  const [adjusting, setAdjusting] = useState<AdjustTarget | null>(null);
  const onAdjust = useCallback((r: StockLevelRow) => setAdjusting(toTarget(r)), []);

  const { data, isLoading, isError, refetch } = useStockLevels({
    page,
    page_size: PAGE_SIZE,
    ...(filter && { filter }),
    ...(search && { search }),
  });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  // A page can run empty under its filter (e.g. restocking the last sold-out row of page 3):
  // step back to the last page that still has rows, or to the first.
  const ranOut = data !== undefined && items.length === 0 && page > 1;
  useEffect(() => {
    if (!ranOut) return;
    const last = Math.ceil(total / PAGE_SIZE);
    writeParams({ page: last > 1 ? last : undefined });
  }, [ranOut, total]);

  const onFilterChange = useCallback(
    (patch: Record<string, string | undefined>) => writeParams({ ...patch, page: undefined }),
    []
  );
  const onPage = (next: number) => writeParams({ page: next });

  let body: React.ReactNode;
  if (isLoading) {
    body = <ProductListSkeleton rows={PAGE_SIZE} />;
  } else if (isError) {
    body = <ListError message="Gagal memuat stok" onRetry={() => refetch()} />;
  } else if (items.length === 0 && search) {
    body = (
      <ListEmpty message="Tidak ada varian yang cocok" search={search}>
        <Button
          variant="outline"
          className="min-h-10"
          onClick={() => writeParams({ search: undefined, filter: undefined, page: undefined })}
        >
          Hapus filter
        </Button>
      </ListEmpty>
    );
  } else if (items.length === 0) {
    body = <ListEmpty message={filter ? EMPTY_FILTERED[filter] : "Belum ada produk"} />;
  } else if (isMobile) {
    body = (
      <MobileCardList
        items={items}
        keyOf={(r) => r.variant_id}
        renderCard={(r) => <StockCard row={r} onAdjust={onAdjust} />}
        pagination={{ total, page, pageSize: PAGE_SIZE, onChange: onPage }}
      />
    );
  } else {
    body = (
      <DataTable
        columns={columns(onAdjust)}
        data={items}
        freezeRightColCount={1}
        pagination={{ total, current: page, pageSize: PAGE_SIZE, onChange: onPage }}
      />
    );
  }

  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      <PageHeader
        title="Stok"
        subtitle="Stok semua varian, yang paling mendesak di atas"
        linkComponent={Link}
      />
      <ListFilters
        searchLabel="Cari produk atau SKU"
        values={{ search, filter }}
        selects={[
          {
            name: "filter",
            label: "Kondisi stok",
            allLabel: "Semua stok",
            options: STOCK_FILTERS.map((value) => ({ value, label: STOCK_FILTER_LABEL[value] })),
          },
        ]}
        onChange={onFilterChange}
      />
      {body}
      <StockAdjustModal variant={adjusting} onClose={() => setAdjusting(null)} />
    </div>
  );
}

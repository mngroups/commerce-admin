"use client";

import { useCan } from "@mono/auth/react";
import { useIsMobile } from "@mono/hooks";
import {
  Button,
  DataTable,
  MobileCardList,
  PageHeader,
  StatusLabel,
  type StatusTone,
  type TableColumn,
} from "@mono/ui";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { DetailButton } from "@/components/detail-button";
import { ListFilters } from "@/components/list-filters";
import { ListEmpty, ListError } from "@/components/list-states";
import { LocalDate } from "@/components/local-time";
import { useCategories } from "@/features/categories/hooks/use-categories";
import { useShopPlan } from "@/features/plan/hooks/use-shop-plan";
import { productLock } from "@/features/plan/lock";
import { formatCount, formatPriceRange } from "@/lib/format";
import { readPage, writeParams } from "@/lib/url-params";

import { useProducts } from "../hooks/use-products";
import {
  PRODUCT_STATUS_LABEL,
  PRODUCT_STATUSES,
  type ProductListItem,
  type ProductStatus,
  productStatusSchema,
} from "../schema";
import { ProductListSkeleton } from "./product-list-skeleton";
import { ProductThumb } from "./product-thumb";

const PAGE_SIZE = 20;

const STATUS_TONE: Record<ProductStatus, StatusTone> = {
  draft: "default",
  active: "success",
  archived: "warning",
};

export function ProductStatusLabel({ status }: { status: ProductStatus }) {
  return <StatusLabel tone={STATUS_TONE[status]}>{PRODUCT_STATUS_LABEL[status]}</StatusLabel>;
}

const Name = ({ product }: { product: ProductListItem }) => (
  <span className="flex min-w-0 items-center gap-3">
    <ProductThumb url={product.cover_url} />
    <span className="min-w-0 font-medium break-words text-foreground">{product.name}</span>
  </span>
);

const COLUMNS: TableColumn<ProductListItem>[] = [
  { id: "name", header: "Nama", minWidth: 220, width: 320, cell: (p) => <Name product={p} /> },
  { id: "status", header: "Status", cell: (p) => <ProductStatusLabel status={p.status} /> },
  {
    id: "variants",
    header: "Varian",
    horizontalAlign: "right",
    cell: (p) => formatCount(p.variant_count),
  },
  {
    id: "price",
    header: "Harga",
    minWidth: 180,
    cell: (p) => formatPriceRange(p.price_min, p.price_max),
  },
  {
    id: "stock",
    header: "Stok",
    horizontalAlign: "right",
    cell: (p) => formatCount(p.stock_total),
  },
  { id: "updated", header: "Diperbarui", cell: (p) => <LocalDate iso={p.updated_at} /> },
  {
    id: "actions",
    header: "Aksi",
    horizontalAlign: "right",
    cell: (p) => <DetailButton href={`/produk/${p.id}`} label={p.name} />,
  },
];

function ProductCard({ product: p }: { product: ProductListItem }) {
  return (
    <article className="min-w-0 overflow-hidden rounded-2xl border bg-card shadow-xs">
      <div className="flex min-w-0 gap-3 p-4">
        <ProductThumb url={p.cover_url} className="size-16" />
        <div className="min-w-0 flex-1 space-y-2">
          <p className="min-w-0 text-base leading-snug font-semibold break-words">{p.name}</p>
          <div className="flex flex-wrap items-center gap-1.5">
            <ProductStatusLabel status={p.status} />
            <span className="text-xs text-muted-foreground">
              {`${formatCount(p.variant_count)} varian · stok ${formatCount(p.stock_total)}`}
            </span>
          </div>
          <p className="text-sm font-medium">{formatPriceRange(p.price_min, p.price_max)}</p>
        </div>
      </div>
      <div className="flex justify-end border-t bg-muted/30 px-4 py-2.5">
        <DetailButton href={`/produk/${p.id}`} label={p.name} />
      </div>
    </article>
  );
}

/** "Produk baru", or a disabled one with the reason once the plan's product limit is reached. */
function NewProductButton() {
  const lock = productLock(useShopPlan().data);
  if (lock) {
    return (
      <div className="flex max-w-xs flex-col items-end gap-1 text-right">
        <Button className="min-h-10" disabled>
          <Plus />
          Produk baru
        </Button>
        <p className="text-xs text-muted-foreground">{lock}</p>
      </div>
    );
  }
  return (
    <Button asChild className="min-h-10">
      <Link href="/produk/baru">
        <Plus />
        Produk baru
      </Link>
    </Button>
  );
}

function parseFilters(params: URLSearchParams) {
  return {
    page: readPage(params),
    search: params.get("search") ?? "",
    status: productStatusSchema.safeParse(params.get("status")).data,
    category_id: params.get("category_id") || undefined,
  };
}

export function ProductsPage() {
  const isMobile = useIsMobile();
  const canManage = useCan("shop.product:manage");
  const { page, search, status, category_id } = parseFilters(useSearchParams());
  const categories = useCategories();

  const { data, isLoading, isError, refetch } = useProducts({
    page,
    page_size: PAGE_SIZE,
    ...(search && { search }),
    ...(status && { status }),
    ...(category_id && { category_id }),
  });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const hasFilters = Boolean(search || status || category_id);

  const onFilterChange = useCallback(
    (patch: Record<string, string | undefined>) => writeParams({ ...patch, page: undefined }),
    []
  );
  const onPage = (next: number) => writeParams({ page: next });

  let body: React.ReactNode;
  if (isLoading) {
    body = <ProductListSkeleton rows={PAGE_SIZE} />;
  } else if (isError) {
    body = <ListError message="Gagal memuat produk" onRetry={() => refetch()} />;
  } else if (items.length === 0 && hasFilters) {
    body = (
      <ListEmpty message="Tidak ada produk yang cocok dengan filter" search={search}>
        <Button
          variant="outline"
          className="min-h-10"
          onClick={() =>
            writeParams({
              search: undefined,
              status: undefined,
              category_id: undefined,
              page: undefined,
            })
          }
        >
          Hapus filter
        </Button>
      </ListEmpty>
    );
  } else if (items.length === 0) {
    body = <ListEmpty message="Belum ada produk">{canManage && <NewProductButton />}</ListEmpty>;
  } else if (isMobile) {
    body = (
      <MobileCardList
        items={items}
        keyOf={(p) => p.id}
        renderCard={(p) => <ProductCard product={p} />}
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
      <PageHeader
        title="Produk"
        subtitle="Katalog, varian, dan stok toko Anda"
        linkComponent={Link}
      >
        {canManage && <NewProductButton />}
      </PageHeader>
      <ListFilters
        searchLabel="Cari nama produk"
        values={{ search, status, category_id }}
        selects={[
          {
            name: "status",
            label: "Status",
            allLabel: "Semua status",
            options: PRODUCT_STATUSES.map((value) => ({
              value,
              label: PRODUCT_STATUS_LABEL[value],
            })),
          },
          {
            name: "category_id",
            label: "Kategori",
            allLabel: "Semua kategori",
            options: (categories.data ?? []).map((c) => ({ value: c.id, label: c.name })),
          },
        ]}
        onChange={onFilterChange}
      />
      {body}
    </div>
  );
}

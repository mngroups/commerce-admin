"use client";

import { Can } from "@mono/auth/react";
import { useIsMobile } from "@mono/hooks";
import {
  Button,
  DataTable,
  MobileCardList,
  PageHeader,
  StatusLabel,
  type TableColumn,
  TableSkeleton,
} from "@mono/ui";
import { Download } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { DetailButton } from "@/components/detail-button";
import { ListFilters } from "@/components/list-filters";
import { ListEmpty, ListError } from "@/components/list-states";
import { LocalDate } from "@/components/local-time";
import { useShopPlan } from "@/features/plan/hooks/use-shop-plan";
import { exportLock } from "@/features/plan/lock";
import { formatCount } from "@/lib/format";
import { formatRupiah } from "@/lib/money";
import { readPage, writeParams } from "@/lib/url-params";

import { useCustomers } from "../hooks/use-customers";
import { useDownload } from "../hooks/use-download";
import { type Customer, customerLabel } from "../schema";

const PAGE_SIZE = 20;
const EXPORT_HREF = "/pelanggan/export";

const detailButton = (c: Customer) => (
  <DetailButton href={`/pelanggan/${c.buyer_id}`} label={customerLabel(c)} />
);
const ConsentBadge = ({ customer }: { customer: Customer }) =>
  customer.marketing_consent ? <StatusLabel tone="success">Setuju promosi</StatusLabel> : null;

const COLUMNS: TableColumn<Customer>[] = [
  {
    id: "name",
    header: "Nama",
    minWidth: 200,
    cell: (c) => (
      <span className="flex min-w-0 flex-wrap items-center gap-1.5">
        <span className="font-medium break-words text-foreground">{c.name ?? "—"}</span>
        <ConsentBadge customer={c} />
      </span>
    ),
  },
  {
    id: "email",
    header: "Email",
    minWidth: 200,
    cell: (c) => <span className="break-all">{c.email ?? "—"}</span>,
  },
  { id: "phone", header: "Telepon", cell: (c) => c.phone ?? "—" },
  {
    id: "orders",
    header: "Pesanan",
    horizontalAlign: "right",
    cell: (c) => formatCount(c.order_count),
  },
  {
    id: "spent",
    header: "Total belanja",
    horizontalAlign: "right",
    cell: (c) => formatRupiah(c.total_spent),
  },
  { id: "last", header: "Terakhir belanja", cell: (c) => <LocalDate iso={c.last_order_at} /> },
  { id: "actions", header: "Aksi", horizontalAlign: "right", cell: detailButton },
];

function CustomerCard({ customer: c }: { customer: Customer }) {
  return (
    <article className="min-w-0 overflow-hidden rounded-2xl border bg-card shadow-xs">
      <div className="min-w-0 space-y-1.5 p-4">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <p className="min-w-0 font-semibold break-words">{c.name ?? "—"}</p>
          <ConsentBadge customer={c} />
        </div>
        <p className="min-w-0 text-sm break-all text-muted-foreground">
          {c.email ?? c.phone ?? "—"}
        </p>
        <p className="text-sm">
          {formatCount(c.order_count)} pesanan · {formatRupiah(c.total_spent)}
        </p>
        <p className="text-xs text-muted-foreground">
          Terakhir <LocalDate iso={c.last_order_at} />
        </p>
      </div>
      <div className="flex justify-end border-t bg-muted/30 px-4 py-2.5">{detailButton(c)}</div>
    </article>
  );
}

/** "Ekspor CSV", or a disabled one with the reason on a plan without it. */
function ExportAction() {
  const lock = exportLock(useShopPlan().data);
  if (!lock) return <ExportButton />;
  return (
    <div className="flex max-w-xs flex-col gap-1 max-md:items-start md:items-end md:text-right">
      <Button variant="outline" className="min-h-10" disabled>
        <Download />
        Ekspor CSV
      </Button>
      <p className="text-xs text-muted-foreground">{lock}</p>
    </div>
  );
}

/** A real link (works without JS), but fetched first so a refusal becomes a toast. */
function ExportButton() {
  const { download, isDownloading } = useDownload();
  return (
    <Button asChild variant="outline" className="min-h-10" aria-disabled={isDownloading}>
      <a
        href={EXPORT_HREF}
        download
        onClick={(event) => {
          event.preventDefault();
          if (!isDownloading) void download(EXPORT_HREF, "pelanggan.csv");
        }}
      >
        <Download />
        Ekspor CSV
      </a>
    </Button>
  );
}

export function CustomersPage() {
  const isMobile = useIsMobile();
  const params = useSearchParams();
  const page = readPage(params);
  const search = params.get("search") ?? "";
  const { data, isLoading, isError, refetch } = useCustomers({
    page,
    page_size: PAGE_SIZE,
    ...(search && { search }),
  });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const onFilterChange = useCallback(
    (patch: Record<string, string | undefined>) => writeParams({ ...patch, page: undefined }),
    []
  );
  const onPage = (next: number) => writeParams({ page: next });

  let body: React.ReactNode;
  if (isLoading) {
    body = (
      <div data-testid="customer-list-skeleton">
        <TableSkeleton rows={PAGE_SIZE} />
      </div>
    );
  } else if (isError) {
    body = <ListError message="Gagal memuat pelanggan" onRetry={() => refetch()} />;
  } else if (items.length === 0) {
    body = (
      <ListEmpty
        message={search ? "Tidak ada pelanggan yang cocok" : "Belum ada pelanggan"}
        search={search}
      />
    );
  } else if (isMobile) {
    body = (
      <MobileCardList
        items={items}
        keyOf={(c) => c.buyer_id}
        renderCard={(c) => <CustomerCard customer={c} />}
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
      <PageHeader title="Pelanggan" subtitle="Pembeli yang pernah memesan" linkComponent={Link}>
        <Can perm="shop.customer:export">
          <ExportAction />
        </Can>
      </PageHeader>
      <ListFilters
        searchLabel="Cari nama, email, atau telepon"
        values={{ search }}
        selects={[]}
        onChange={onFilterChange}
      />
      {body}
    </div>
  );
}

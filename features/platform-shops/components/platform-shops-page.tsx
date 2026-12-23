"use client";

import { useIsMobile } from "@mono/hooks";
import { useModalToggle } from "@mono/hooks/next";
import {
  Button,
  DataTable,
  MobileCardList,
  PageHeader,
  StatusLabel,
  type TableColumn,
  TableSkeleton,
} from "@mono/ui";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { DetailButton } from "@/components/detail-button";
import { ListFilters } from "@/components/list-filters";
import { ListEmpty, ListError } from "@/components/list-states";
import { formatDate } from "@/lib/format";
import { PLATFORM_TIMEZONE } from "@/lib/timezone";
import { readPage, writeParams } from "@/lib/url-params";

import { usePlatformShops } from "../hooks/use-platform-shops";
import { type PlatformShop, UUID } from "../schema";
import { CreateShopModal } from "./create-shop-modal";

const PAGE_SIZE = 20;

function ShopStatus({ shop }: { shop: PlatformShop }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      {shop.status === "active" ? (
        <StatusLabel tone="success">Aktif</StatusLabel>
      ) : (
        <StatusLabel tone="danger">Ditangguhkan</StatusLabel>
      )}
      {shop.orders_frozen && <StatusLabel tone="danger">Dibekukan</StatusLabel>}
      {shop.in_trial && <StatusLabel tone="warning">Masa awal</StatusLabel>}
      {shop.is_sandbox && <StatusLabel tone="warning">Mode uji</StatusLabel>}
    </span>
  );
}

/** The first block of a uuid keeps the column narrow; the full id is the tooltip. */
const shortId = (id: string) => (id.length > 12 ? `${id.slice(0, 8)}…` : id);

const detailHref = (s: PlatformShop) => `/platform/toko/${s.id}`;

const COLUMNS: TableColumn<PlatformShop>[] = [
  {
    id: "name",
    header: "Nama",
    minWidth: 200,
    cell: (s) => <span className="font-medium break-words text-foreground">{s.name}</span>,
  },
  {
    id: "slug",
    header: "Slug",
    minWidth: 160,
    cell: (s) => <span className="break-all">{s.slug}</span>,
  },
  {
    id: "domain",
    header: "Domain",
    minWidth: 180,
    cell: (s) => <span className="break-all">{s.domain ?? "—"}</span>,
  },
  {
    id: "org",
    header: "Organisasi",
    minWidth: 120,
    cell: (s) => (
      <span className="font-mono text-xs" title={s.org_id}>
        {shortId(s.org_id)}
      </span>
    ),
  },
  { id: "status", header: "Status", cell: (s) => <ShopStatus shop={s} /> },
  { id: "created", header: "Dibuat", cell: (s) => formatDate(s.created_at, PLATFORM_TIMEZONE) },
  {
    id: "actions",
    header: "Aksi",
    cell: (s) => <DetailButton href={detailHref(s)} label={s.name} />,
  },
];

function ShopCard({ shop: s }: { shop: PlatformShop }) {
  return (
    <article className="min-w-0 space-y-1.5 rounded-2xl border bg-card p-4 shadow-xs">
      <div className="flex min-w-0 items-start justify-between gap-2">
        <p className="min-w-0 font-semibold break-words">{s.name}</p>
        <ShopStatus shop={s} />
      </div>
      <p className="min-w-0 text-sm break-all text-muted-foreground">{s.slug}</p>
      <p className="min-w-0 font-mono text-xs break-all text-muted-foreground">Org {s.org_id}</p>
      {s.domain && <p className="min-w-0 text-sm break-all">{s.domain}</p>}
      <p className="text-xs text-muted-foreground">
        Dibuat {formatDate(s.created_at, PLATFORM_TIMEZONE)}
      </p>
      <div className="flex justify-end pt-1">
        <DetailButton href={detailHref(s)} label={s.name} />
      </div>
    </article>
  );
}

export function PlatformShopsPage() {
  const isMobile = useIsMobile();
  const params = useSearchParams();
  const page = readPage(params);
  const orgInput = params.get("org_id") ?? "";
  // Only a whole uuid filters; anything else waits (and says so) rather than 422.
  const orgId = UUID.test(orgInput.trim()) ? orgInput.trim() : undefined;
  const [creating, setCreating] = useModalToggle("create-shop");
  const { data, isLoading, isError, refetch } = usePlatformShops({
    page,
    page_size: PAGE_SIZE,
    ...(orgId && { org_id: orgId }),
  });
  const onFilterChange = useCallback(
    (patch: Record<string, string | undefined>) =>
      writeParams({ org_id: patch.search?.trim(), page: undefined }),
    []
  );
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const onPage = (next: number) => writeParams({ page: next });

  let body: React.ReactNode;
  if (isLoading) {
    body = (
      <div data-testid="platform-shops-skeleton">
        <TableSkeleton rows={8} />
      </div>
    );
  } else if (isError) {
    body = <ListError message="Gagal memuat toko" onRetry={() => refetch()} />;
  } else if (items.length === 0) {
    body = <ListEmpty message={orgId ? "Tidak ada toko di organisasi ini" : "Belum ada toko"} />;
  } else if (isMobile) {
    body = (
      <MobileCardList
        items={items}
        keyOf={(s) => s.id}
        renderCard={(s) => <ShopCard shop={s} />}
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
      <PageHeader title="Toko" subtitle="Semua toko di platform" linkComponent={Link}>
        <Button className="min-h-10" onClick={() => setCreating(true)}>
          <Plus />
          Toko baru
        </Button>
      </PageHeader>
      <div className="space-y-1">
        <ListFilters
          searchLabel="Filter ID organisasi"
          values={{ search: orgInput }}
          selects={[]}
          onChange={onFilterChange}
        />
        {orgInput && !orgId && <p className="text-xs text-destructive">ID organisasi harus UUID</p>}
      </div>
      {body}
      <CreateShopModal open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}

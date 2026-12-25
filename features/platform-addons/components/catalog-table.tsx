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
import { Pencil } from "lucide-react";
import Link from "next/link";

import { ListEmpty, ListError } from "@/components/list-states";
import { AddonBadge } from "@/features/addons/components/addon-badge";
import type { Addon } from "@/features/addons/schema";
import { formatRupiah } from "@/lib/money";

import { usePlatformCatalog } from "../hooks/use-platform-addons";

const editHref = (a: Addon) => `/platform/add-ons/katalog/${a.id}`;

function EditButton({ addon }: { addon: Addon }) {
  return (
    <Button asChild variant="outline" size="sm" className="min-h-10 shrink-0">
      <Link href={editHref(addon)} aria-label={`Ubah ${addon.name}`}>
        <Pencil />
        Ubah
      </Link>
    </Button>
  );
}

function ActiveLabel({ active }: { active: boolean }) {
  return active ? (
    <StatusLabel tone="success">Aktif</StatusLabel>
  ) : (
    <StatusLabel tone="default">Tidak aktif</StatusLabel>
  );
}

const COLUMNS: TableColumn<Addon>[] = [
  {
    id: "name",
    header: "Nama",
    minWidth: 200,
    cell: (a) => (
      <div className="flex min-w-0 items-center gap-3">
        <AddonBadge icon={a.icon} color={a.color} size="sm" />
        <div className="min-w-0">
          <p className="font-medium break-words text-foreground">{a.name}</p>
          <p className="text-xs text-muted-foreground">{a.code}</p>
        </div>
      </div>
    ),
  },
  { id: "price", header: "Harga", horizontalAlign: "right", cell: (a) => formatRupiah(a.price) },
  { id: "active", header: "Aktif", cell: (a) => <ActiveLabel active={a.active} /> },
  { id: "position", header: "Urutan", horizontalAlign: "right", cell: (a) => a.position },
  {
    id: "actions",
    header: "Aksi",
    horizontalAlign: "right",
    cell: (a) => <EditButton addon={a} />,
  },
];

function CatalogCard({ addon: a }: { addon: Addon }) {
  return (
    <article className="min-w-0 overflow-hidden rounded-2xl border bg-card shadow-xs">
      <div className="min-w-0 space-y-2 p-4">
        <div className="flex min-w-0 items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <AddonBadge icon={a.icon} color={a.color} size="sm" />
            <p className="min-w-0 font-semibold break-words">{a.name}</p>
          </div>
          <ActiveLabel active={a.active} />
        </div>
        <p className="text-sm font-medium">{formatRupiah(a.price)}</p>
        <p className="text-xs break-all text-muted-foreground">{`${a.code} · urutan ${a.position}`}</p>
      </div>
      <div className="flex justify-end border-t bg-muted/30 px-4 py-2.5">
        <EditButton addon={a} />
      </div>
    </article>
  );
}

/** Every add-on, sold or not, in the catalog's order. */
export function CatalogTable() {
  const isMobile = useIsMobile();
  const { data, isLoading, isError, refetch } = usePlatformCatalog();
  const items = data ?? [];

  if (isLoading) return <TableSkeleton rows={4} />;
  if (isError) return <ListError message="Gagal memuat katalog" onRetry={() => refetch()} />;
  if (items.length === 0) return <ListEmpty message="Belum ada add-on" />;
  if (isMobile)
    return (
      <MobileCardList
        items={items}
        keyOf={(a) => a.id}
        renderCard={(a) => <CatalogCard addon={a} />}
      />
    );
  return <DataTable columns={COLUMNS} data={items} freezeRightColCount={1} />;
}

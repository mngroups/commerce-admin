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
import { Upload } from "lucide-react";
import Link from "next/link";
import { DetailButton } from "@/components/detail-button";
import { ListEmpty, ListError } from "@/components/list-states";
import { formatDate } from "@/lib/format";
import { PLATFORM_TIMEZONE } from "@/lib/timezone";

import { usePlatformThemes } from "../hooks/use-platform-themes";
import type { PlatformTheme } from "../schema";
import { ThemeHeading } from "./theme-heading";

const detail = (t: PlatformTheme) => (
  <DetailButton href={`/platform/tema/${t.id}`} label={t.look?.name ?? t.id} />
);

const COLUMNS: TableColumn<PlatformTheme>[] = [
  { id: "theme", header: "Tema", minWidth: 240, cell: (t) => <ThemeHeading {...t} /> },
  { id: "version", header: "Versi", cell: (t) => t.version },
  { id: "grants", header: "Akses", cell: (t) => `${t.grants} toko` },
  { id: "live", header: "Dipakai", cell: (t) => `${t.live_shops} toko` },
  { id: "imported", header: "Diimpor", cell: (t) => formatDate(t.imported_at, PLATFORM_TIMEZONE) },
  { id: "actions", header: "Aksi", cell: detail },
];

function ThemeRowCard({ theme: t }: { theme: PlatformTheme }) {
  return (
    <article className="min-w-0 space-y-3 rounded-2xl border bg-card p-4 shadow-xs">
      <ThemeHeading {...t} />
      <p className="text-sm">
        Versi {t.version} · akses {t.grants} toko · dipakai {t.live_shops} toko
      </p>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          Diimpor {formatDate(t.imported_at, PLATFORM_TIMEZONE)}
        </p>
        {detail(t)}
      </div>
    </article>
  );
}

/** An MN operator's list of custom themes. The built-in ones are not here: every shop has them. */
export function PlatformThemesPage() {
  const isMobile = useIsMobile();
  const { data, isPending, isError, refetch } = usePlatformThemes();

  let body: React.ReactNode;
  if (isPending) {
    body = (
      <div data-testid="platform-themes-skeleton">
        <TableSkeleton rows={4} />
      </div>
    );
  } else if (isError) {
    body = <ListError message="Gagal memuat tema" onRetry={() => refetch()} />;
  } else if (data.length === 0) {
    body = <ListEmpty message="Belum ada tema khusus" />;
  } else if (isMobile) {
    body = (
      <MobileCardList
        items={data}
        keyOf={(t) => t.id}
        renderCard={(t) => <ThemeRowCard theme={t} />}
      />
    );
  } else {
    body = <DataTable columns={COLUMNS} data={data} />;
  }

  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      <PageHeader
        title="Tema toko"
        subtitle="Tema khusus buatan MN untuk toko tertentu"
        linkComponent={Link}
      >
        <Button asChild className="min-h-10">
          <Link href="/platform/tema/impor">
            <Upload />
            Impor tema
          </Link>
        </Button>
      </PageHeader>
      {body}
    </div>
  );
}

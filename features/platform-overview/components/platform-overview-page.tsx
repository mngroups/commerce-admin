"use client";

import { useIsMobile } from "@mono/hooks";
import { DataTable, MobileCardList, PageHeader, Skeleton, type TableColumn } from "@mono/ui";
import { CircleAlert, Layers, Sparkles, Store } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useId } from "react";

import { DetailButton } from "@/components/detail-button";
import { KpiTile } from "@/components/kpi-tile";
import { ListEmpty, ListError } from "@/components/list-states";
import { useCanOpen } from "@/features/app-shell/hooks/use-can-open";
import { PLAN_CODES, type PlanCode } from "@/features/plan/schema";
import { formatCount, formatDate } from "@/lib/format";
import { formatRupiah } from "@/lib/money";
import { PLATFORM_TIMEZONE } from "@/lib/timezone";

import { usePlatformOverview } from "../hooks/use-platform-overview";
import type { PlatformOverview } from "../schema";

const PLAN_LABELS: Record<PlanCode, string> = {
  mulai: "Mulai",
  tumbuh: "Tumbuh",
  multichannel: "Multi-channel",
};

type Trial = PlatformOverview["trials_ending"][number];
type ShopRef = { id: string; name: string };

const detailButton = (shop: ShopRef) => (
  <DetailButton href={`/platform/toko/${shop.id}`} label={shop.name} />
);

const nameColumn = <T extends ShopRef>(): TableColumn<T> => ({
  id: "name",
  header: "Nama",
  minWidth: 200,
  cell: (s) => <span className="font-medium break-words text-foreground">{s.name}</span>,
});

const actionColumn = <T extends ShopRef>(): TableColumn<T> => ({
  id: "actions",
  header: "Aksi",
  cell: detailButton,
});

const trialEnd = (t: Trial) => formatDate(t.period_end, PLATFORM_TIMEZONE);

const TRIAL_COLUMNS: TableColumn<Trial>[] = [
  nameColumn<Trial>(),
  { id: "plan", header: "Paket", cell: (t) => PLAN_LABELS[t.plan_code] },
  { id: "end", header: "Berakhir", cell: trialEnd },
  actionColumn<Trial>(),
];

const OWNERLESS_COLUMNS: TableColumn<ShopRef>[] = [nameColumn(), actionColumn()];

/** One titled list of shops: a table on desktop, cards on mobile. */
function ShopList<T extends ShopRef>({
  title,
  items,
  columns,
  detail,
  empty,
}: {
  title: string;
  /** null = the API could not tell; `empty` then says why. */
  items: T[] | null;
  columns: TableColumn<T>[];
  /** The second line of a mobile card. */
  detail?: (item: T) => string;
  empty: string;
}) {
  const isMobile = useIsMobile();
  const titleId = useId();
  let body: ReactNode;
  if (!items?.length) body = <ListEmpty message={empty} />;
  else if (isMobile) {
    body = (
      <MobileCardList
        items={items}
        keyOf={(s) => s.id}
        renderCard={(s) => (
          <article className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-2xl border bg-card p-4 shadow-xs">
            <div className="min-w-0">
              <p className="font-semibold break-words">{s.name}</p>
              {detail && <p className="text-sm text-muted-foreground">{detail(s)}</p>}
            </div>
            {detailButton(s)}
          </article>
        )}
      />
    );
  } else body = <DataTable columns={columns} data={items} freezeRightColCount={1} />;

  return (
    <section aria-labelledby={titleId} className="min-w-0 space-y-3">
      <h2 id={titleId} className="text-base font-semibold">
        {title}
      </h2>
      {body}
    </section>
  );
}

function PlanBreakdown({ rows }: { rows: PlatformOverview["shops_by_plan"] }) {
  const count = (plan: PlanCode, status: "setup" | "active" | "trial") =>
    rows.find((r) => r.plan_code === plan && r.status === status)?.count ?? 0;
  const text = (plan: PlanCode) => {
    const parts = [
      `${formatCount(count(plan, "active"))} aktif`,
      `${formatCount(count(plan, "trial"))} trial`,
    ];
    const setup = count(plan, "setup");
    if (setup > 0) parts.push(`${formatCount(setup)} penyiapan`);
    return parts.join(" · ");
  };
  return (
    <ul className="space-y-1 text-sm">
      {PLAN_CODES.map((plan) => (
        <li key={plan} className="flex flex-wrap justify-between gap-x-3">
          <span className="font-medium">{PLAN_LABELS[plan]}</span>
          <span className="text-muted-foreground tabular-nums">{text(plan)}</span>
        </li>
      ))}
    </ul>
  );
}

function Tiles({ data }: { data: PlatformOverview }) {
  const canOpen = useCanOpen();
  const linkTo = (href: string) => (canOpen(href) ? href : undefined);
  const shops = linkTo("/platform/toko");
  return (
    <div className="grid gap-3 sm:grid-cols-2 md:gap-4 xl:grid-cols-4">
      <KpiTile
        id="total_shops"
        label="Total toko"
        value={formatCount(data.total_shops)}
        icon={Store}
        tone="bg-primary/10 text-primary"
        href={shops}
      />
      <KpiTile
        id="new_shops"
        label="Toko baru bulan ini"
        value={formatCount(data.new_shops_this_month)}
        icon={Sparkles}
        tone="bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
        href={shops}
      />
      <KpiTile
        id="overdue"
        label="Tagihan tertunggak"
        value={formatCount(data.overdue_invoices.count)}
        icon={CircleAlert}
        tone="bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
        href={linkTo("/platform/tagihan")}
      >
        <p className="text-sm text-muted-foreground tabular-nums">
          {formatRupiah(data.overdue_invoices.total)}
        </p>
      </KpiTile>
      <KpiTile
        id="plans"
        label="Paket"
        icon={Layers}
        tone="bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300"
        href={shops}
      >
        <PlanBreakdown rows={data.shops_by_plan} />
      </KpiTile>
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div data-testid="platform-overview-skeleton" className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 md:gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-32 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-48 rounded-2xl" />
      <Skeleton className="h-48 rounded-2xl" />
    </div>
  );
}

export function PlatformOverviewPage() {
  const { data, isLoading, refetch } = usePlatformOverview();

  let body: ReactNode;
  if (isLoading) body = <OverviewSkeleton />;
  // A failed background reload keeps what is on screen.
  else if (!data) body = <ListError message="Gagal memuat ringkasan" onRetry={() => refetch()} />;
  else {
    body = (
      <div className="space-y-6 md:space-y-8">
        <Tiles data={data} />
        <ShopList
          title="Trial berakhir 7 hari lagi"
          items={data.trials_ending}
          columns={TRIAL_COLUMNS}
          detail={(t) => `${PLAN_LABELS[t.plan_code]} · berakhir ${trialEnd(t)}`}
          empty="Tidak ada trial yang berakhir"
        />
        <ShopList
          title="Toko tanpa pemilik"
          items={data.shops_without_owner}
          columns={OWNERLESS_COLUMNS}
          empty={
            data.shops_without_owner === null
              ? "Data pemilik tidak bisa dimuat"
              : "Semua toko sudah punya pemilik"
          }
        />
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      <PageHeader title="Dashboard Platform" subtitle="Ringkasan semua toko" linkComponent={Link} />
      {body}
    </div>
  );
}

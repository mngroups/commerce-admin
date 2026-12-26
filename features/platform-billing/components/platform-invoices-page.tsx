"use client";

import { useIsMobile } from "@mono/hooks";
import { useModalParam } from "@mono/hooks/next";
import {
  Button,
  DataTable,
  FloatingSelect,
  Form,
  MobileCardList,
  PageHeader,
  TabBar,
  type TableColumn,
  TableSkeleton,
} from "@mono/ui";
import { RefreshCw } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { ListEmpty, ListError } from "@/components/list-states";
import {
  InvoiceDetailButton,
  InvoiceStatus,
  InvoiceSubject,
} from "@/features/billing/components/invoices-page";
import {
  INVOICE_KIND_LABELS,
  INVOICE_KINDS,
  INVOICE_STATUSES,
  type Invoice,
  periodText,
  subjectText,
} from "@/features/billing/schema";
import { formatRupiah } from "@/lib/money";
import { toast } from "@/lib/toast";
import { readPage, writeParams } from "@/lib/url-params";

import { useBuildDrafts, usePlatformInvoices } from "../hooks/use-platform-invoices";
import type { PlatformInvoiceListParams, PlatformInvoiceStatus } from "../schema";
import { AttentionPanel } from "./attention-panel";
import { PlatformInvoiceModal } from "./platform-invoice-modal";

const PAGE_SIZE = 20;
const MODES = ["detail"] as const;
const ALL = "all";

const TABS: { key: PlatformInvoiceStatus | typeof ALL; label: string }[] = [
  { key: ALL, label: "Semua" },
  { key: "draft", label: "Draf" },
  { key: "issued", label: "Terbit" },
  { key: "paid", label: "Lunas" },
  { key: "void", label: "Dibatalkan" },
];

/** The last 12 billing months, newest first, in WIB. */
export function recentPeriods(now = new Date()): string[] {
  const [year, month] = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
  })
    .format(now)
    .split("-")
    .map(Number);
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(year, month - 1 - i, 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  });
}

const numberText = (inv: Invoice) => inv.number || "—";
const labelOf = (inv: Invoice) => inv.number || `draf ${inv.shop_name}`;

function columns(onOpen: (id: string) => void): TableColumn<Invoice>[] {
  return [
    {
      id: "number",
      header: "Nomor",
      minWidth: 150,
      cell: (inv) => <span className="font-medium text-foreground">{numberText(inv)}</span>,
    },
    {
      id: "shop",
      header: "Toko",
      minWidth: 180,
      cell: (inv) => <span className="break-words">{inv.shop_name}</span>,
    },
    { id: "period", header: "Untuk", cell: (inv) => <InvoiceSubject invoice={inv} /> },
    {
      id: "total",
      header: "Total",
      horizontalAlign: "right",
      cell: (inv) => formatRupiah(inv.total),
    },
    { id: "status", header: "Status", cell: (inv) => <InvoiceStatus invoice={inv} /> },
    {
      id: "actions",
      header: "Aksi",
      horizontalAlign: "right",
      cell: (inv) => <InvoiceDetailButton invoice={inv} onOpen={onOpen} label={labelOf(inv)} />,
    },
  ];
}

function InvoiceCard({ invoice: inv, onOpen }: { invoice: Invoice; onOpen: (id: string) => void }) {
  return (
    <article className="min-w-0 overflow-hidden rounded-2xl border bg-card shadow-xs">
      <div className="min-w-0 space-y-2 p-4">
        <div className="flex min-w-0 items-start justify-between gap-2">
          <p className="min-w-0 font-semibold break-words">{inv.shop_name}</p>
          <InvoiceStatus invoice={inv} />
        </div>
        <p className="text-sm font-medium">{formatRupiah(inv.total)}</p>
        <p className="text-xs break-all text-muted-foreground">
          {`${numberText(inv)} · ${subjectText(inv)}`}
        </p>
      </div>
      <div className="flex justify-end border-t bg-muted/30 px-4 py-2.5">
        <InvoiceDetailButton invoice={inv} onOpen={onOpen} label={labelOf(inv)} />
      </div>
    </article>
  );
}

function PeriodFilter({
  period,
  onChange,
}: {
  period: string | undefined;
  onChange: (period: string | undefined) => void;
}) {
  const form = useForm<{ period: string }>({ defaultValues: { period: period ?? ALL } });
  const picked = form.watch("period");
  useEffect(() => {
    const next = picked === ALL ? undefined : picked;
    if (next !== period) onChange(next);
  }, [picked, period, onChange]);
  return (
    <Form {...form}>
      <div className="w-full md:w-56">
        <FloatingSelect
          control={form.control}
          name="period"
          label="Bulan"
          options={[
            { value: ALL, label: "Semua bulan" },
            ...recentPeriods().map((p) => ({ value: p, label: periodText(p) })),
          ]}
        />
      </div>
    </Form>
  );
}

type Kind = NonNullable<PlatformInvoiceListParams["kind"]>;

function KindFilter({
  kind,
  onChange,
}: {
  kind: Kind | undefined;
  onChange: (kind: Kind | undefined) => void;
}) {
  const form = useForm<{ kind: string }>({ defaultValues: { kind: kind ?? ALL } });
  const picked = form.watch("kind");
  useEffect(() => {
    const next = picked === ALL ? undefined : (picked as Kind);
    if (next !== kind) onChange(next);
  }, [picked, kind, onChange]);
  return (
    <Form {...form}>
      <div className="w-full md:w-48">
        <FloatingSelect
          control={form.control}
          name="kind"
          label="Jenis"
          options={[
            { value: ALL, label: "Semua jenis" },
            ...INVOICE_KINDS.map((k) => ({ value: k, label: INVOICE_KIND_LABELS[k] })),
          ]}
        />
      </div>
    </Form>
  );
}

const kindParam = (value: string | null): Kind | undefined =>
  (INVOICE_KINDS as readonly string[]).includes(value ?? "") ? (value as Kind) : undefined;
const statusParam = (value: string | null): PlatformInvoiceStatus | undefined =>
  (INVOICE_STATUSES as readonly string[]).includes(value ?? "")
    ? (value as PlatformInvoiceStatus)
    : undefined;
const periodParam = (value: string | null) =>
  value && /^\d{4}-\d{2}$/.test(value) ? value : undefined;

/** MN operators: every shop's invoices, the attention lists, and the monthly draft build. */
export function PlatformInvoicesPage() {
  const isMobile = useIsMobile();
  const search = useSearchParams();
  const page = readPage(search);
  const status = statusParam(search.get("status"));
  const period = periodParam(search.get("period"));
  const kind = kindParam(search.get("kind"));
  const { modal, openModal, closeModal } = useModalParam(MODES);
  const { data, isLoading, isError, refetch } = usePlatformInvoices({
    page,
    page_size: PAGE_SIZE,
    ...(status && { status }),
    ...(period && { period }),
    ...(kind && { kind }),
  });
  const build = useBuildDrafts();
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const onOpen = (id: string) => openModal("detail", id);
  const onPage = (next: number) => writeParams({ page: next });

  const buildDrafts = () =>
    build.mutate(undefined, {
      onSuccess: (r) =>
        toast.success(`${r.created} dibuat, ${r.updated} diperbarui, ${r.skipped} dilewati`),
    });

  let body: React.ReactNode;
  if (isLoading) {
    body = (
      <div data-testid="platform-invoice-skeleton">
        <TableSkeleton rows={6} />
      </div>
    );
  } else if (isError) {
    body = <ListError message="Gagal memuat tagihan" onRetry={() => refetch()} />;
  } else if (items.length === 0) {
    body = <ListEmpty message="Belum ada tagihan" />;
  } else if (isMobile) {
    body = (
      <MobileCardList
        items={items}
        keyOf={(inv) => inv.id}
        renderCard={(inv) => <InvoiceCard invoice={inv} onOpen={onOpen} />}
        pagination={{ total, page, pageSize: PAGE_SIZE, onChange: onPage }}
      />
    );
  } else {
    body = (
      <DataTable
        columns={columns(onOpen)}
        data={items}
        freezeRightColCount={1}
        pagination={{ total, current: page, pageSize: PAGE_SIZE, onChange: onPage }}
      />
    );
  }

  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      <PageHeader title="Tagihan toko" subtitle="Tagihan Omza ke semua toko" linkComponent={Link}>
        <Button className="min-h-10" onClick={buildDrafts} disabled={build.isPending}>
          <RefreshCw />
          Buat draf
        </Button>
      </PageHeader>
      <AttentionPanel />
      <div className="min-w-0 space-y-4">
        <TabBar
          aria-label="Status tagihan"
          bleed
          items={TABS}
          active={status ?? ALL}
          onChange={(key) =>
            writeParams({ status: key === ALL ? undefined : key, page: undefined })
          }
        />
        <div className="flex flex-col gap-3 md:flex-row">
          <PeriodFilter
            period={period}
            onChange={(next) => writeParams({ period: next, page: undefined })}
          />
          <KindFilter
            kind={kind}
            onChange={(next) => writeParams({ kind: next, page: undefined })}
          />
        </div>
      </div>
      {body}
      <PlatformInvoiceModal
        id={modal?.mode === "detail" ? (modal.target ?? null) : null}
        onClose={closeModal}
      />
    </div>
  );
}

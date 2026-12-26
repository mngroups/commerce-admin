"use client";

import { useIsMobile } from "@mono/hooks";
import { useModalParam } from "@mono/hooks/next";
import {
  Button,
  DataTable,
  MobileCardList,
  PageHeader,
  StatusLabel,
  type TableColumn,
  TableSkeleton,
} from "@mono/ui";
import { Eye } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ListEmpty, ListError } from "@/components/list-states";
import { LocalDate } from "@/components/local-time";
import { formatRupiah } from "@/lib/money";
import { readPage, writeParams } from "@/lib/url-params";

import { useInvoices } from "../hooks/use-invoices";
import { INVOICE_KIND_LABELS, type Invoice, invoiceStatus, subjectText } from "../schema";
import { InvoiceDetailModal } from "./invoice-detail-modal";

const PAGE_SIZE = 20;
const MODES = ["detail"] as const;

const dueText = (inv: Invoice) => (inv.due_at ? <LocalDate iso={inv.due_at} /> : "–");

/** The invoice's month, or what an add-on or upfront invoice pays for, with a badge. */
export function InvoiceSubject({ invoice }: { invoice: Invoice }) {
  if (invoice.kind === "monthly") return <>{subjectText(invoice)}</>;
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <StatusLabel tone="info">{INVOICE_KIND_LABELS[invoice.kind]}</StatusLabel>
      <span>{subjectText(invoice)}</span>
    </span>
  );
}

export function InvoiceStatus({ invoice }: { invoice: Invoice }) {
  const { label, tone } = invoiceStatus(invoice);
  return <StatusLabel tone={tone}>{label}</StatusLabel>;
}

/** Same look as `components/detail-button.tsx`, but opens the detail modal instead of a page. */
export function InvoiceDetailButton({
  invoice,
  onOpen,
  label = invoice.number,
}: {
  invoice: Invoice;
  onOpen: (id: string) => void;
  /** What the button's accessible name points at; a draft has no number yet. */
  label?: string;
}) {
  return (
    <Button
      variant="outline"
      size="sm"
      className="min-h-10 shrink-0"
      aria-label={`Lihat detail ${label}`}
      onClick={() => onOpen(invoice.id)}
    >
      <Eye />
      Lihat detail
    </Button>
  );
}

function columns(onOpen: (id: string) => void): TableColumn<Invoice>[] {
  return [
    {
      id: "number",
      header: "Nomor",
      minWidth: 160,
      cell: (inv) => <span className="font-medium text-foreground">{inv.number}</span>,
    },
    { id: "period", header: "Untuk", cell: (inv) => <InvoiceSubject invoice={inv} /> },
    {
      id: "total",
      header: "Total",
      horizontalAlign: "right",
      cell: (inv) => formatRupiah(inv.total),
    },
    { id: "due", header: "Jatuh tempo", cell: dueText },
    { id: "status", header: "Status", cell: (inv) => <InvoiceStatus invoice={inv} /> },
    {
      id: "actions",
      header: "Aksi",
      horizontalAlign: "right",
      cell: (inv) => <InvoiceDetailButton invoice={inv} onOpen={onOpen} />,
    },
  ];
}

function InvoiceCard({ invoice: inv, onOpen }: { invoice: Invoice; onOpen: (id: string) => void }) {
  return (
    <article className="min-w-0 overflow-hidden rounded-2xl border bg-card shadow-xs">
      <div className="min-w-0 space-y-2 p-4">
        <div className="flex min-w-0 items-start justify-between gap-2">
          <p className="min-w-0 font-semibold break-all">{inv.number}</p>
          <InvoiceStatus invoice={inv} />
        </div>
        <p className="text-sm font-medium">{formatRupiah(inv.total)}</p>
        <p className="text-xs text-muted-foreground">
          {subjectText(inv)} · jatuh tempo {dueText(inv)}
        </p>
      </div>
      <div className="flex justify-end border-t bg-muted/30 px-4 py-2.5">
        <InvoiceDetailButton invoice={inv} onOpen={onOpen} />
      </div>
    </article>
  );
}

export function InvoicesPage() {
  const isMobile = useIsMobile();
  const page = readPage(useSearchParams());
  const { modal, openModal, closeModal } = useModalParam(MODES);
  const { data, isLoading, isError, refetch } = useInvoices({ page, page_size: PAGE_SIZE });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const onOpen = (id: string) => openModal("detail", id);
  const onPage = (next: number) => writeParams({ page: next });

  let body: React.ReactNode;
  if (isLoading) {
    body = (
      <div data-testid="invoice-list-skeleton">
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
      <PageHeader
        title="Tagihan"
        subtitle="Tagihan langganan, fee dan add-on dari Omza"
        linkComponent={Link}
      />
      {body}
      <InvoiceDetailModal
        id={modal?.mode === "detail" ? (modal.target ?? null) : null}
        onClose={closeModal}
      />
    </div>
  );
}

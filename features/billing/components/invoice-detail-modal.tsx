"use client";

import { Button, DynamicModal, InfoNote, Skeleton, StatusLabel } from "@mono/ui";
import { useQueryClient } from "@tanstack/react-query";
import { CreditCard } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useShopTimezone } from "@/features/shop/hooks/use-shop-settings";
import { shopKey, useShopId } from "@/features/shop/shop-context";
import { formatCount, formatDate } from "@/lib/format";
import { formatRupiah } from "@/lib/money";
import { payWithSnap } from "@/lib/payments/snap";
import type { ShopTimezone } from "@/lib/timezone";

import { INVOICES_KEY, useInvoice, usePayInvoice } from "../hooks/use-invoices";
import {
  canPay,
  INVOICE_KIND_LABELS,
  type Invoice,
  invoiceStatus,
  LINE_KIND_LABELS,
  subjectText,
} from "../schema";

const dateOr = (iso: string | null, tz: ShopTimezone) => (iso ? formatDate(iso, tz) : "–");

function DetailSkeleton() {
  return (
    <div className="space-y-3" data-testid="invoice-detail-skeleton">
      <Skeleton className="h-5 w-2/3" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
    </div>
  );
}

export function Facts({ invoice, timezone }: { invoice: Invoice; timezone: ShopTimezone }) {
  const { label, tone } = invoiceStatus(invoice);
  const facts: [string, string][] = [
    [
      invoice.kind === "monthly" ? "Periode" : INVOICE_KIND_LABELS[invoice.kind],
      subjectText(invoice),
    ],
    ["Terbit", dateOr(invoice.issued_at, timezone)],
    ["Jatuh tempo", dateOr(invoice.due_at, timezone)],
  ];
  if (invoice.paid_at) facts.push(["Dibayar", formatDate(invoice.paid_at, timezone)]);
  return (
    <div className="space-y-3">
      <StatusLabel tone={tone}>{label}</StatusLabel>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        {facts.map(([term, value]) => (
          <div key={term} className="min-w-0">
            <dt className="text-muted-foreground">{term}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** The invoice's charges and total; `lineAction` adds a control to a line (the operator's delete). */
export function Lines({
  invoice,
  lineAction,
}: {
  invoice: Invoice;
  lineAction?: (line: Invoice["lines"][number]) => React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <ul className="divide-y rounded-xl border">
        {invoice.lines.map((line) => (
          <li key={line.id} className="flex min-w-0 items-start justify-between gap-3 p-3">
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">{LINE_KIND_LABELS[line.kind]}</p>
              <p className="text-sm font-medium break-words">{line.description}</p>
              {line.quantity !== 1 && (
                <p className="text-xs text-muted-foreground">× {formatCount(line.quantity)}</p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <p className="text-sm font-medium">{formatRupiah(line.amount)}</p>
              {lineAction?.(line)}
            </div>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between px-3 text-sm">
        <span className="font-semibold">Total</span>
        <span className="font-semibold">{formatRupiah(invoice.total)}</span>
      </div>
    </div>
  );
}

function PayFooter({ invoice, onDone }: { invoice: Invoice; onDone: () => void }) {
  const pay = usePayInvoice();
  return (
    <Button
      className="min-h-10 w-full md:w-auto"
      disabled={pay.isPending}
      onClick={() =>
        pay.mutate(invoice.id, {
          onSuccess: (live) => void payWithSnap(live.popup, live.payment_url, { onDone }),
        })
      }
    >
      <CreditCard />
      Bayar
    </Button>
  );
}

/** Read-only invoice detail; `id` comes from the URL (`?modal=detail&target=<id>`). */
export function InvoiceDetailModal({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { data: invoice, isLoading, isError } = useInvoice(id);
  const timezone = useShopTimezone();
  const shopId = useShopId();
  const qc = useQueryClient();
  // Set once a payment window closed: the webhook, not the popup, decides when it is paid.
  const [waitingFor, setWaitingFor] = useState<string | null>(null);
  const onPaid = () => {
    setWaitingFor(id);
    void qc.invalidateQueries({ queryKey: shopKey(shopId, INVOICES_KEY) });
  };

  let body: React.ReactNode = <DetailSkeleton />;
  if (isError) {
    body = <p className="py-6 text-center text-sm text-muted-foreground">Gagal memuat tagihan</p>;
  } else if (invoice && !isLoading) {
    body = (
      <div className="space-y-5">
        <Facts invoice={invoice} timezone={timezone} />
        <Lines invoice={invoice} />
        {invoice.addon_purchase_id && (
          <Button asChild variant="outline" className="min-h-10">
            <Link href={`/add-ons/pembelian/${invoice.addon_purchase_id}`}>Lihat pembelian</Link>
          </Button>
        )}
        {invoice.status === "issued" && waitingFor === invoice.id && (
          <InfoNote
            type="info"
            title="Menunggu konfirmasi pembayaran"
            description="Status berubah otomatis setelah Midtrans mengonfirmasi. Tekan Bayar lagi bila belum selesai."
          />
        )}
      </div>
    );
  }

  return (
    <DynamicModal
      open={id !== null}
      onOpenChange={(open) => !open && onClose()}
      title={invoice ? `Tagihan ${invoice.number}` : "Tagihan"}
      footer={
        invoice && canPay(invoice) ? <PayFooter invoice={invoice} onDone={onPaid} /> : undefined
      }
    >
      {body}
    </DynamicModal>
  );
}

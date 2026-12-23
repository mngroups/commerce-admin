"use client";

import { Button, DynamicModal, PageHeader, Skeleton } from "@mono/ui";
import { CreditCard, ExternalLink, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { ListError } from "@/components/list-states";
import { LocalDate, LocalDateTime } from "@/components/local-time";
import { formatRupiah } from "@/lib/money";

import { useCancelPurchase, usePayPurchase, usePurchase } from "../hooks/use-addons";
import type { Purchase } from "../schema";
import { openPayment } from "./purchase-form";
import { PurchaseStatusLabel } from "./purchase-status";

const BACK = { href: "/add-ons", label: "Kembali ke Add-ons" };

function Timeline({ purchase: p }: { purchase: Purchase }) {
  const steps: [string, string | null][] = [
    ["Dibeli", p.created_at],
    ["Dibayar", p.paid_at],
    ["Dikerjakan", p.started_at],
    ["Selesai", p.done_at],
  ];
  if (p.cancelled_at) steps.push(["Batal", p.cancelled_at]);
  return (
    <ol className="space-y-2 text-sm">
      {steps.map(([label, at]) => (
        <li key={label} className="flex justify-between gap-4">
          <span className={at ? "font-medium" : "text-muted-foreground"}>{label}</span>
          <span className="text-muted-foreground">{at ? <LocalDateTime iso={at} /> : "–"}</span>
        </li>
      ))}
    </ol>
  );
}

function Answers({ purchase: p }: { purchase: Purchase }) {
  const a = p.answers;
  const rows: [string, React.ReactNode][] = [];
  if (a.contact_whatsapp) rows.push(["WhatsApp", a.contact_whatsapp]);
  if (a.daily_budget !== undefined) rows.push(["Budget harian", formatRupiah(a.daily_budget)]);
  if (a.product_ids) rows.push(["Produk", `${a.product_ids.length} produk`]);
  if (a.attachments?.length) rows.push(["Materi", `${a.attachments.length} berkas`]);
  if (a.material_link) rows.push(["Link materi", a.material_link]);
  if (a.notes) rows.push(["Catatan", a.notes]);
  return (
    <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
      {rows.map(([term, value]) => (
        <div key={term} className="min-w-0">
          <dt className="text-muted-foreground">{term}</dt>
          <dd className="font-medium break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** One purchase: where it stands, the team's note, and paying or cancelling while unpaid. */
export function PurchaseDetailPage({ id }: { id: string }) {
  const { data: p, isLoading, isError, refetch } = usePurchase(id);
  const pay = usePayPurchase();
  const cancel = useCancelPurchase();
  const [confirming, setConfirming] = useState(false);

  if (isLoading) return <Skeleton className="h-60 w-full" />;
  if (isError || !p)
    return <ListError message="Gagal memuat pembelian" onRetry={() => refetch()} />;
  const awaiting = p.status === "awaiting_payment";

  return (
    <div className="max-w-3xl min-w-0 space-y-6 md:space-y-8">
      <PageHeader title={p.addon_name} back={BACK} linkComponent={Link} />
      <section className="space-y-4 rounded-2xl border bg-card p-4 shadow-xs md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <PurchaseStatusLabel status={p.status} />
          <p className="text-lg font-semibold">{formatRupiah(p.price)}</p>
        </div>
        <p className="text-sm text-muted-foreground">
          Tagihan <span className="font-medium text-foreground">{p.invoice.number}</span>
          {awaiting && p.invoice.due_at && (
            <>
              {" "}
              · bayar sebelum <LocalDate iso={p.invoice.due_at} />
            </>
          )}
        </p>
        {p.cancel_reason && <p className="text-sm">{p.cancel_reason}</p>}
        {awaiting && (
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <Button
              className="min-h-11"
              disabled={pay.isPending}
              onClick={() =>
                pay.mutate(p.id, { onSuccess: (next) => openPayment(next.invoice.payment_url) })
              }
            >
              <CreditCard />
              Bayar
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              disabled={cancel.isPending}
              onClick={() => setConfirming(true)}
            >
              <X />
              Batalkan
            </Button>
            {p.invoice.payment_url && (
              <a
                href={p.invoice.payment_url}
                target="_blank"
                rel="noopener"
                className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                Buka halaman pembayaran
                <ExternalLink className="size-4" />
              </a>
            )}
          </div>
        )}
      </section>
      {p.operator_note && (
        <section className="space-y-2 rounded-2xl border bg-card p-4 shadow-xs md:p-6">
          <h2 className="text-base font-semibold">Catatan dari tim</h2>
          <p className="text-sm whitespace-pre-line">{p.operator_note}</p>
          {p.operator_note_at && (
            <p className="text-xs text-muted-foreground">
              <LocalDateTime iso={p.operator_note_at} />
            </p>
          )}
        </section>
      )}
      <section className="space-y-4 rounded-2xl border bg-card p-4 shadow-xs md:p-6">
        <h2 className="text-base font-semibold">Perjalanan pesanan</h2>
        <Timeline purchase={p} />
      </section>
      <section className="space-y-4 rounded-2xl border bg-card p-4 shadow-xs md:p-6">
        <h2 className="text-base font-semibold">Data yang Anda kirim</h2>
        <Answers purchase={p} />
      </section>
      <DynamicModal
        open={confirming}
        onOpenChange={setConfirming}
        title="Batalkan pembelian?"
        description="Tagihannya dibatalkan dan link pembayaran tidak bisa dipakai lagi."
        confirmLabel="Batalkan pembelian"
        cancelLabel="Kembali"
        variant="danger"
        loading={cancel.isPending}
        onConfirm={() => cancel.mutate(p.id, { onSuccess: () => setConfirming(false) })}
      />
    </div>
  );
}

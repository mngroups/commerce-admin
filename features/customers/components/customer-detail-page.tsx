"use client";

import { useCan } from "@mono/auth/react";
import { PageHeader, Skeleton, StatusLabel } from "@mono/ui";
import Link from "next/link";
import type { ReactNode } from "react";
import { DetailButton } from "@/components/detail-button";
import { ListError } from "@/components/list-states";
import { LocalDate } from "@/components/local-time";
import { OrderStatusLabel } from "@/components/order-status-label";
import { formatCount } from "@/lib/format";
import { formatRupiah } from "@/lib/money";

import { useCustomer } from "../hooks/use-customers";
import { type CustomerDetail, customerLabel } from "../schema";
import { CustomerNoteForm } from "./customer-note-form";

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section
      aria-labelledby={id}
      className="min-w-0 space-y-3 rounded-2xl border bg-card p-4 md:p-5"
    >
      <h2 id={id} className="text-base font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium">{value}</dd>
    </div>
  );
}

function Orders({ customer }: { customer: CustomerDetail }) {
  const canOpen = useCan("shop.order:view");
  if (customer.orders.length === 0) {
    return <p className="text-sm text-muted-foreground">Belum ada pesanan</p>;
  }
  return (
    <ul className="min-w-0 divide-y">
      {customer.orders.map((o) => (
        <li
          key={o.id}
          className="flex min-w-0 flex-wrap items-center justify-between gap-2 py-3 first:pt-0"
        >
          <div className="min-w-0 space-y-1">
            <p className="font-medium break-all">{o.number}</p>
            <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              <OrderStatusLabel status={o.status} />
              <span>
                <LocalDate iso={o.created_at} />
              </span>
              <span>· {formatRupiah(o.total)}</span>
            </p>
          </div>
          {canOpen && <DetailButton href={`/pesanan/${o.id}`} label={o.number} />}
        </li>
      ))}
    </ul>
  );
}

/** One buyer: who they are, what they bought, and the seller's note. */
export function CustomerDetailPage({ buyerId }: { buyerId: string }) {
  const { data: customer, isLoading, isError, refetch } = useCustomer(buyerId);

  if (isLoading) {
    return (
      <div data-testid="customer-detail-skeleton" className="space-y-6">
        <Skeleton className="h-10 w-1/2 rounded-xl" />
        <Skeleton className="h-40 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }
  if (isError || !customer) {
    return <ListError message="Gagal memuat pelanggan" onRetry={() => refetch()} />;
  }

  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      <PageHeader
        title={customerLabel(customer)}
        subtitle={
          <span className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
            {customer.email && <span className="break-all">{customer.email}</span>}
            {customer.email && customer.phone && <span aria-hidden="true">·</span>}
            {customer.phone && <span>{customer.phone}</span>}
            {customer.marketing_consent && <StatusLabel tone="success">Setuju promosi</StatusLabel>}
          </span>
        }
        back={{ href: "/pelanggan", label: "Kembali ke pelanggan" }}
        linkComponent={Link}
      />
      <div className="grid min-w-0 gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <Section id="customer-stats" title="Ringkasan">
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Stat label="Pesanan" value={formatCount(customer.order_count)} />
              <Stat label="Total belanja" value={formatRupiah(customer.total_spent)} />
              <Stat label="Pertama belanja" value={<LocalDate iso={customer.first_order_at} />} />
              <Stat label="Terakhir belanja" value={<LocalDate iso={customer.last_order_at} />} />
            </dl>
          </Section>
          <Section id="customer-orders" title="Riwayat pesanan">
            <Orders customer={customer} />
          </Section>
        </div>
        <div className="min-w-0">
          <Section id="customer-note" title="Catatan penjual">
            <CustomerNoteForm
              key={customer.note}
              buyerId={customer.buyer_id}
              note={customer.note}
            />
          </Section>
        </div>
      </div>
    </div>
  );
}

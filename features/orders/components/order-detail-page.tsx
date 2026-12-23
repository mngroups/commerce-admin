"use client";

import type { LedgerType } from "@mono/commerce";
import { Button, PageHeader } from "@mono/ui";
import { cn } from "@mono/utils";
import { Printer } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { ChannelBadge } from "@/components/channel-badge";
import { CodBadge } from "@/components/cod-badge";
import { ListError } from "@/components/list-states";
import { LocalDateTime } from "@/components/local-time";
import { OrderStatusLabel } from "@/components/order-status-label";
import { formatCount } from "@/lib/format";
import { formatRupiah } from "@/lib/money";

import { useOrder } from "../hooks/use-orders";
import { formatAddress, type Order } from "../schema";
import { BuyerRecord } from "./buyer-record";
import { CourierPanel } from "./courier-panel";
import { OrderActions } from "./order-actions";
import { OrderDetailSkeleton } from "./order-detail-skeleton";
import { OrderTimeline } from "./order-timeline";
import { RefundPanel } from "./refund-panel";

const LEDGER_LABEL: Record<LedgerType, string> = {
  sale: "Penjualan",
  discount: "Diskon",
  shipping_fee: "Ongkir",
  gateway_fee: "Biaya payment gateway",
  platform_fee: "Biaya platform",
  marketplace_fee: "Biaya marketplace",
  refund: "Pengembalian dana",
  payout: "Pencairan",
  channel_payout: "Pencairan channel",
  courier_cost: "Biaya kurir",
  cod_fee: "Biaya COD",
};

const PAYMENT_LABEL: Record<string, string> = {
  manual_transfer: "Transfer manual",
  xendit: "Xendit",
  midtrans: "Midtrans",
  marketplace: "Marketplace",
  cod: "Bayar di tempat (COD)",
};

function Section({
  id,
  title,
  className,
  children,
}: {
  id: string;
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn("min-w-0 space-y-3 rounded-2xl border bg-card p-4 md:p-5", className)}
    >
      <h2 id={id} className="text-base font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Row({ label, value, strong }: { label: ReactNode; value: ReactNode; strong?: boolean }) {
  return (
    <div className={cn("flex min-w-0 justify-between gap-3 text-sm", strong && "font-semibold")}>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right break-words">{value}</dd>
    </div>
  );
}

function Lines({ order }: { order: Order }) {
  return (
    <ul className="min-w-0 divide-y">
      {order.lines.map((l) => (
        <li key={l.variant_id} className="flex min-w-0 justify-between gap-3 py-3 first:pt-0">
          <div className="min-w-0">
            <p className="font-medium break-words">{l.product_name}</p>
            <p className="text-xs text-muted-foreground">
              {l.variant_label && <span>{l.variant_label} · </span>}
              <span className="break-all">{l.sku}</span>
            </p>
            <p className="text-xs text-muted-foreground">
              {formatCount(l.qty)} × {formatRupiah(l.unit_price)}
            </p>
          </div>
          <p className="shrink-0 text-sm font-medium">{formatRupiah(l.line_total)}</p>
        </li>
      ))}
    </ul>
  );
}

function Totals({ order }: { order: Order }) {
  const discountLabel = order.voucher_code ? `Diskon (${order.voucher_code})` : "Diskon";
  return (
    <dl className="space-y-2">
      <Row label="Subtotal" value={formatRupiah(order.subtotal)} />
      {order.discount_amount > 0 && (
        <Row label={discountLabel} value={`−${formatRupiah(order.discount_amount)}`} />
      )}
      <Row label="Ongkir" value={formatRupiah(order.shipping_cost)} />
      {order.tax_amount > 0 && <Row label="Pajak" value={formatRupiah(order.tax_amount)} />}
      <Row label="Total" value={formatRupiah(order.total)} strong />
    </dl>
  );
}

function Buyer({ order }: { order: Order }) {
  const { name, email, phone } = order.buyer;
  const address = formatAddress(order.address);
  return (
    <div className="min-w-0 space-y-3 text-sm">
      <div className="min-w-0">
        <p className="font-medium break-words">{name ?? order.buyer_name}</p>
        {email && <p className="break-all text-muted-foreground">{email}</p>}
        {phone && <p className="text-muted-foreground">{phone}</p>}
      </div>
      <BuyerRecord order={order} />
      {address.length > 0 && (
        <address className="min-w-0 not-italic">
          {address.map((line) => (
            <p key={line} className="min-w-0 break-words">
              {line}
            </p>
          ))}
        </address>
      )}
    </div>
  );
}

/** A COD order the courier may still collect from the buyer. */
const COLLECTING: readonly string[] = ["awaiting_confirmation", "processing", "shipped"];

function PaymentAndShipment({ order }: { order: Order }) {
  const { payment, shipment } = order;
  const cod = payment.method === "cod";
  // A COD order's deadline is the seller's: it lapses unless they accept it.
  const waiting = !cod || order.status === "awaiting_confirmation";
  return (
    <dl className="space-y-2">
      <Row label="Metode" value={PAYMENT_LABEL[payment.method] ?? payment.method} />
      {cod && !payment.paid_at && COLLECTING.includes(order.status) && (
        <Row label="Tagih ke pembeli" value={formatRupiah(order.total)} strong />
      )}
      {payment.paid_at ? (
        <Row label="Dibayar" value=<LocalDateTime iso={payment.paid_at} /> />
      ) : (
        payment.expires_at &&
        waiting && (
          <Row
            label={cod ? "Batas konfirmasi" : "Batas bayar"}
            value=<LocalDateTime iso={payment.expires_at} />
          />
        )
      )}
      <Row label="Kurir" value={[shipment.courier, shipment.service].filter(Boolean).join(" · ")} />
      <Row label="Nomor resi" value={shipment.tracking_number ?? "—"} />
      {shipment.tracking_number && (
        <div className="flex justify-end pt-1">
          <Button asChild variant="outline" className="min-h-10">
            <a href={`/label/${order.id}`} target="_blank" rel="noopener">
              <Printer />
              Cetak label
            </a>
          </Button>
        </div>
      )}
      {order.external_order_id && <Row label="ID marketplace" value={order.external_order_id} />}
    </dl>
  );
}

function Ledger({ ledger }: { ledger: Order["ledger"] }) {
  return (
    <dl className="space-y-2">
      {ledger.map((e, i) => (
        <Row
          key={i}
          label={
            <>
              <span>{LEDGER_LABEL[e.type]}</span>
              <span className="block text-xs">
                <LocalDateTime iso={e.occurred_at} />
              </span>
            </>
          }
          value={formatRupiah(e.amount)}
        />
      ))}
    </dl>
  );
}

/** One order: what was bought, by whom, where it goes, and the seller's next step. */
export function OrderDetailPage({ id }: { id: string }) {
  const { data: order, isLoading, isError, refetch } = useOrder(id);

  if (isLoading) return <OrderDetailSkeleton />;
  if (isError || !order) {
    return <ListError message="Gagal memuat pesanan" onRetry={() => refetch()} />;
  }

  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      <PageHeader
        title={order.number}
        subtitle={
          <span className="flex flex-wrap items-center gap-1.5">
            <OrderStatusLabel status={order.status} />
            <ChannelBadge type={order.channel.type} />
            <CodBadge method={order.payment.method} />
            <span className="text-sm text-muted-foreground">
              <LocalDateTime iso={order.created_at} />
            </span>
          </span>
        }
        back={{ href: "/pesanan", label: "Kembali ke pesanan" }}
        linkComponent={Link}
      >
        <OrderActions order={order} />
      </PageHeader>
      <div className="grid min-w-0 gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <Section id="order-lines" title="Barang">
            <Lines order={order} />
          </Section>
          <Section id="order-totals" title="Ringkasan">
            <Totals order={order} />
          </Section>
          <Section id="order-history" title="Riwayat">
            <OrderTimeline history={order.history} />
          </Section>
        </div>
        <div className="min-w-0 space-y-6">
          <Section id="order-buyer" title="Pembeli">
            <Buyer order={order} />
          </Section>
          <Section id="order-payment" title="Pembayaran & pengiriman">
            <PaymentAndShipment order={order} />
          </Section>
          {(order.buyer_protected || order.refund) && (
            <Section id="order-protection" title="Perlindungan pembeli">
              <RefundPanel order={order} />
            </Section>
          )}
          {order.courier && (
            <Section id="order-courier" title="Kurir">
              <CourierPanel courier={order.courier} />
            </Section>
          )}
          {order.ledger.length > 0 && (
            <Section id="order-ledger" title="Pembukuan">
              <Ledger ledger={order.ledger} />
            </Section>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import { InfoNote, PageHeader, Skeleton } from "@mono/ui";
import { Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { ListError } from "@/components/list-states";

import { useAddon, useCatalog } from "../hooks/use-addons";
import { AddonBadge } from "./addon-badge";
import { OrderSummary } from "./order-summary";
import { PurchaseForm } from "./purchase-form";

const BACK = { href: "/add-ons", label: "Kembali ke Add-ons" };
const FORM_ID = "addon-purchase-form";
const STEPS = [
  "Isi data di bawah, lalu bayar",
  "Tim kami menghubungi lewat WhatsApp",
  "Pesanan selesai dan statusnya jadi Selesai",
];
const CARD = "space-y-3 rounded-2xl border bg-card p-4 shadow-xs md:p-6";

/** Blank lines split the operator's description into paragraphs; single breaks stay. */
const paragraphs = (text: string) =>
  text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

/** One add-on: what you get, how it works and the order form, beside a sticky price card. */
export function AddonDetailPage({ code }: { code: string }) {
  const { data: addon, isLoading, isError, refetch } = useAddon(code);
  const catalog = useCatalog();
  const [busy, setBusy] = useState(false);

  if (isLoading) {
    return (
      <div className="space-y-4" data-testid="addon-detail-skeleton">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }
  if (isError || !addon) {
    return <ListError message="Add-on tidak ditemukan" onRetry={() => refetch()} />;
  }
  const blocked = catalog.data && !catalog.data.buyable ? catalog.data.blocked_reason : null;
  const disabled = Boolean(blocked) || !catalog.data;

  return (
    <div className="max-w-6xl min-w-0 space-y-6 pb-24 md:space-y-8 lg:pb-0">
      <div className="flex min-w-0 items-start gap-3">
        <div className="min-w-0 flex-1">
          <PageHeader
            title={addon.name}
            subtitle={addon.tagline || addon.summary}
            back={BACK}
            linkComponent={Link}
          />
        </div>
        <AddonBadge icon={addon.icon} color={addon.color} size="lg" />
      </div>
      <div className="min-w-0 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-6">
        <div className="min-w-0 space-y-6">
          {addon.highlights.length > 0 && (
            <section className={CARD}>
              <h2 className="text-base font-semibold">Yang Anda dapat</h2>
              <ul className="space-y-2">
                {addon.highlights.map((point, i) => (
                  <li key={`${i}-${point}`} className="flex gap-2 text-sm break-words">
                    <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                    {point}
                  </li>
                ))}
              </ul>
              {paragraphs(addon.description).map((p, i) => (
                <p key={`${i}-${p}`} className="text-sm whitespace-pre-line text-muted-foreground">
                  {p}
                </p>
              ))}
            </section>
          )}
          {addon.highlights.length === 0 && (
            <section className={CARD}>
              {paragraphs(addon.description).map((p, i) => (
                <p key={`${i}-${p}`} className="text-sm whitespace-pre-line">
                  {p}
                </p>
              ))}
            </section>
          )}
          <section className={CARD}>
            <h2 className="text-base font-semibold">Cara kerjanya</h2>
            <ol className="space-y-2">
              {STEPS.map((step, i) => (
                <li key={step} className="flex items-start gap-3 text-sm">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
          </section>
          <section className={`${CARD} space-y-4`}>
            <h2 className="text-base font-semibold">Data untuk tim kami</h2>
            {blocked && <InfoNote type="warning" description={blocked} />}
            <PurchaseForm
              addon={addon}
              disabled={disabled}
              formId={FORM_ID}
              onBusyChange={setBusy}
            />
          </section>
        </div>
        <OrderSummary price={addon.price} formId={FORM_ID} busy={busy} disabled={disabled} />
      </div>
    </div>
  );
}

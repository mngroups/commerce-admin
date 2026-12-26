"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { INVOICE_KIND_LABELS } from "@/features/billing/schema";
import { formatDate } from "@/lib/format";
import { formatRupiah } from "@/lib/money";
import { PLATFORM_TIMEZONE } from "@/lib/timezone";

import { useAttention } from "../hooks/use-platform-invoices";

function Panel({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="min-w-0 rounded-2xl border bg-card p-4">
      <h2 id={id} className="mb-2 text-sm font-semibold">
        {title}
      </h2>
      <ul className="min-w-0 space-y-2 text-sm">{children}</ul>
    </section>
  );
}

const shopLink = (id: string, name: string) => (
  <Link href={`/platform/toko/${id}`} className="font-medium break-words underline">
    {name}
  </Link>
);

/** What operators should act on: trials that ended, invoices past due. Hidden when empty. */
export function AttentionPanel() {
  const { data } = useAttention();
  if (!data || (data.trials_ended.length === 0 && data.overdue.length === 0)) return null;
  return (
    <div className="grid min-w-0 gap-4 md:grid-cols-2">
      {data.trials_ended.length > 0 && (
        <Panel id="attention-trials" title="Uji coba selesai">
          {data.trials_ended.map((t) => (
            <li key={t.shop_id} className="flex min-w-0 flex-wrap justify-between gap-x-3">
              {shopLink(t.shop_id, t.shop_name)}
              <span className="text-muted-foreground">{`berakhir ${formatDate(t.trial_ended_at, PLATFORM_TIMEZONE)}`}</span>
            </li>
          ))}
        </Panel>
      )}
      {data.overdue.length > 0 && (
        <Panel id="attention-overdue" title="Lewat jatuh tempo">
          {data.overdue.map((o) => (
            <li key={o.invoice_id} className="min-w-0 space-y-0.5">
              <div className="flex min-w-0 flex-wrap justify-between gap-x-3">
                <span className="min-w-0 font-medium break-all">
                  {o.number}
                  {o.kind === "upfront" && (
                    <span className="ml-2 font-normal text-muted-foreground">
                      {INVOICE_KIND_LABELS.upfront}
                    </span>
                  )}
                </span>
                <span>{formatRupiah(o.total)}</span>
              </div>
              <div className="flex min-w-0 flex-wrap justify-between gap-x-3">
                {shopLink(o.shop_id, o.shop_name)}
                <span className="text-destructive">{`${o.days_overdue} hari`}</span>
              </div>
            </li>
          ))}
        </Panel>
      )}
    </div>
  );
}

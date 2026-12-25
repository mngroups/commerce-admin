"use client";

import { Button } from "@mono/ui";
import { Check } from "lucide-react";

import { formatRupiah } from "@/lib/money";

const PROMISES = ["Dikerjakan setelah lunas", "Bisa dibatalkan selama belum dibayar"];

function OrderButton({
  formId,
  busy,
  disabled,
  className,
}: {
  formId: string;
  busy: boolean;
  disabled: boolean;
  className?: string;
}) {
  return (
    <Button type="submit" form={formId} className={className} disabled={disabled || busy}>
      Pesan &amp; bayar
    </Button>
  );
}

/**
 * The price and the order button. From `lg` a card that stays in view beside the form; below
 * it a bar fixed to the bottom of the screen. Both submit the form on the left by its id.
 */
export function OrderSummary({
  price,
  formId,
  busy,
  disabled,
}: {
  price: number;
  formId: string;
  busy: boolean;
  disabled: boolean;
}) {
  return (
    <>
      <aside className="sticky top-6 hidden space-y-4 rounded-2xl border bg-card p-5 shadow-xs lg:block">
        <span className="inline-block rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
          Sekali bayar
        </span>
        <p className="text-2xl font-semibold">{formatRupiah(price)}</p>
        <ul className="space-y-1.5 border-t pt-4">
          {PROMISES.map((line) => (
            <li key={line} className="flex gap-2 text-sm text-muted-foreground">
              <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
              {line}
            </li>
          ))}
        </ul>
        <OrderButton formId={formId} busy={busy} disabled={disabled} className="min-h-11 w-full" />
      </aside>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-lg font-semibold">{formatRupiah(price)}</p>
            <p className="text-xs text-muted-foreground">Sekali bayar</p>
          </div>
          <OrderButton formId={formId} busy={busy} disabled={disabled} className="min-h-11" />
        </div>
      </div>
    </>
  );
}

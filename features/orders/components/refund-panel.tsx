"use client";

import type { RefundStatus } from "@mono/commerce";
import { InfoNote } from "@mono/ui";

import { LocalDateTime } from "@/components/local-time";
import { formatRupiah } from "@/lib/money";

import type { Order } from "../schema";

const REFUND_LABEL: Record<RefundStatus, string> = {
  requested: "Dana sedang dikembalikan ke pembeli",
  succeeded: "Dana sudah dikembalikan ke pembeli",
  failed: "Dana gagal dikembalikan",
  manual: "Dana dikembalikan manual oleh tim Omza",
};

/**
 * Buyer protection on one order: the ship-by time (in the shop's zone) while it still counts,
 * and the refund once the order was cancelled. Nothing for an order that is not protected.
 */
export function RefundPanel({
  order,
}: {
  order: Pick<Order, "buyer_protected" | "ship_deadline_at" | "refund">;
}) {
  const { buyer_protected: protectedOrder, ship_deadline_at: deadline, refund } = order;
  if (!protectedOrder && !refund) return null;
  return (
    <div className="min-w-0 space-y-3 text-sm">
      {deadline && (
        <p>
          Kirim sebelum <LocalDateTime iso={deadline} />
        </p>
      )}
      {protectedOrder && !deadline && !refund && (
        <p className="text-muted-foreground">Pesanan ini dilindungi.</p>
      )}
      {refund && (
        <div className="space-y-2">
          <p className="font-medium">{REFUND_LABEL[refund.status]}</p>
          <p className="text-muted-foreground">{formatRupiah(refund.amount)}</p>
          {refund.status === "failed" && refund.failure && (
            <InfoNote type="error" description={`Alasan: ${refund.failure}`} />
          )}
        </div>
      )}
    </div>
  );
}

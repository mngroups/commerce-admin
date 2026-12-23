"use client";

import type { RefundStatus } from "@mono/commerce";
import { InfoNote } from "@mono/ui";

import { LocalDateTime } from "@/components/local-time";
import { formatRupiah } from "@/lib/money";
import { refundFailureLabel } from "@/lib/refund-failure";

import type { Order } from "../schema";

const REFUND_LABEL: Record<RefundStatus, string> = {
  requested: "Dana sedang dikembalikan ke pembeli",
  succeeded: "Dana sudah dikembalikan ke pembeli",
  failed: "Dana gagal dikembalikan",
  manual: "Dana belum dikembalikan: kembalikan sendiri ke pembeli",
};

const NEXT_STEP = "Kembalikan dana pembeli sendiri, lalu hubungi tim Omza dengan bukti transfer.";

/** The ship-by time only counts while the order can still be shipped. */
const SHIPPABLE = new Set(["paid", "processing"]);

/**
 * Buyer protection on one order: the ship-by time (in the shop's zone) while it still counts,
 * and the refund once the order was cancelled. Nothing for an order that is not protected.
 */
export function RefundPanel({
  order,
}: {
  order: Pick<Order, "buyer_protected" | "ship_deadline_at" | "refund" | "status">;
}) {
  const { buyer_protected: protectedOrder, refund } = order;
  const deadline = SHIPPABLE.has(order.status) ? order.ship_deadline_at : null;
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
          {(refund.status === "failed" || refund.status === "manual") && (
            <InfoNote
              type={refund.status === "failed" ? "error" : "warning"}
              description={
                <span className="block space-y-1">
                  {refund.failure && (
                    <span className="block">Alasan: {refundFailureLabel(refund.failure)}</span>
                  )}
                  <span className="block font-medium">{NEXT_STEP}</span>
                </span>
              }
            />
          )}
        </div>
      )}
    </div>
  );
}

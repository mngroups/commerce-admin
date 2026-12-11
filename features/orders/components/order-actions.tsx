"use client";

import { Can } from "@mono/auth/react";
import { Button, DynamicModal } from "@mono/ui";
import { useState } from "react";

import { formatRupiah } from "@/lib/money";
import { toast } from "@/lib/toast";

import { useOrderAction } from "../hooks/use-orders";
import { availableActions, type Order } from "../schema";
import { CancelOrderModal } from "./cancel-order-modal";
import { ShipOrderModal } from "./ship-order-modal";

type Dialog = "confirm" | "ship" | "cancel" | null;

/** The seller's next steps for this order. Every button waits while any action runs. */
function OrderActionButtons({ order }: { order: Order }) {
  const action = useOrderAction();
  const [dialog, setDialog] = useState<Dialog>(null);
  const close = () => setDialog(null);
  const kinds = availableActions(order);
  if (kinds.length === 0) return null;
  const busy = action.isPending;

  return (
    <div className="flex flex-wrap gap-2">
      {kinds.includes("confirm") && (
        <Button className="min-h-10" disabled={busy} onClick={() => setDialog("confirm")}>
          Konfirmasi pembayaran
        </Button>
      )}
      {kinds.includes("check") && (
        <Button
          className="min-h-10"
          disabled={busy}
          onClick={() =>
            action.mutate(
              { id: order.id, kind: "check" },
              {
                onSuccess: (next) =>
                  next.status === order.status
                    ? toast.info("Belum ada pembayaran masuk")
                    : toast.success("Pembayaran diterima"),
              }
            )
          }
        >
          Periksa pembayaran
        </Button>
      )}
      {kinds.includes("ship") && (
        <Button className="min-h-10" disabled={busy} onClick={() => setDialog("ship")}>
          Kirim pesanan
        </Button>
      )}
      {kinds.includes("complete") && (
        <Button
          className="min-h-10"
          disabled={busy}
          onClick={() =>
            action.mutate(
              { id: order.id, kind: "complete" },
              { onSuccess: () => toast.success("Pesanan selesai") }
            )
          }
        >
          Selesaikan
        </Button>
      )}
      {kinds.includes("cancel") && (
        <Button
          variant="outline"
          className="min-h-10"
          disabled={busy}
          onClick={() => setDialog("cancel")}
        >
          Batalkan
        </Button>
      )}

      <DynamicModal
        open={dialog === "confirm"}
        onOpenChange={close}
        title="Konfirmasi pembayaran?"
        description={`Pastikan transfer ${formatRupiah(order.total)} sudah masuk`}
        confirmLabel="Konfirmasi"
        cancelLabel="Batal"
        loading={busy}
        onConfirm={() =>
          action.mutate(
            { id: order.id, kind: "confirm" },
            {
              onSuccess: () => toast.success("Pembayaran dikonfirmasi"),
              onSettled: close,
            }
          )
        }
      />
      <ShipOrderModal order={order} open={dialog === "ship"} onClose={close} action={action} />
      <CancelOrderModal order={order} open={dialog === "cancel"} onClose={close} action={action} />
    </div>
  );
}

export function OrderActions({ order }: { order: Order }) {
  return (
    <Can perm="shop.order:manage">
      <OrderActionButtons order={order} />
    </Can>
  );
}

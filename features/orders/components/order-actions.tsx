"use client";

import { Can } from "@mono/auth/react";
import { Button, DynamicModal } from "@mono/ui";
import { useState } from "react";

import { formatRupiah } from "@/lib/money";
import { toast } from "@/lib/toast";

import { useOrderAction } from "../hooks/use-orders";
import { availableActions, type Order } from "../schema";
import { AcceptOrderModal } from "./accept-order-modal";
import { BookCourierModal } from "./book-courier-modal";
import { CancelOrderModal } from "./cancel-order-modal";
import { LinkCourierModal } from "./link-courier-modal";
import { ShipOrderModal } from "./ship-order-modal";

type Dialog =
  | "accept"
  | "reject"
  | "confirm"
  | "book"
  | "ship"
  | "cancel_courier"
  | "link_courier"
  | "received"
  | "refund"
  | "cancel"
  | null;

/** Steps that only need a yes. */
const CONFIRMS = {
  confirm: {
    title: "Konfirmasi pembayaran?",
    description: (o: Order) => `Pastikan transfer ${formatRupiah(o.total)} sudah masuk`,
    label: "Konfirmasi",
    done: "Pembayaran dikonfirmasi",
    danger: false,
  },
  cancel_courier: {
    title: "Batalkan kurir?",
    description: (o: Order) =>
      o.courier?.status === "booking"
        ? "Cek dulu di dasbor Biteship. Kalau kurirnya sudah terpesan, isi nomor pesanannya saja, atau batalkan juga di sana supaya tidak datang dua kurir."
        : "Pesanan tetap diproses. Anda bisa memesan kurir lain sesudahnya.",
    label: "Batalkan kurir",
    done: "Kurir dibatalkan",
    danger: true,
  },
  received: {
    title: "Barang sudah diterima?",
    description: () =>
      "Stok kembali tersedia untuk dijual. Pastikan paket sudah sampai di toko dan isinya lengkap.",
    label: "Sudah diterima",
    done: "Barang diterima kembali",
    danger: false,
  },
  refund: {
    title: "Catat dana dikembalikan?",
    description: (o: Order) =>
      `Pastikan ${formatRupiah(o.total)} sudah Anda kirim ke pembeli. Omza hanya mencatatnya di pembukuan.`,
    label: "Catat",
    done: "Dana dikembalikan",
    danger: false,
  },
} as const;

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
      {kinds.includes("accept") && (
        <Button className="min-h-10" disabled={busy} onClick={() => setDialog("accept")}>
          Terima pesanan
        </Button>
      )}
      {kinds.includes("reject") && (
        <Button
          variant="outline"
          className="min-h-10"
          disabled={busy}
          onClick={() => setDialog("reject")}
        >
          Tolak
        </Button>
      )}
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
      {kinds.includes("book") && (
        <Button className="min-h-10" disabled={busy} onClick={() => setDialog("book")}>
          Pesan kurir
        </Button>
      )}
      {kinds.includes("ship") && (
        <Button
          variant={kinds.includes("book") ? "outline" : "default"}
          className="min-h-10"
          disabled={busy}
          onClick={() => setDialog("ship")}
        >
          {kinds.includes("book") ? "Isi resi manual" : "Kirim pesanan"}
        </Button>
      )}
      {kinds.includes("received") && (
        <Button className="min-h-10" disabled={busy} onClick={() => setDialog("received")}>
          Barang sudah diterima
        </Button>
      )}
      {kinds.includes("refund") && (
        <Button className="min-h-10" disabled={busy} onClick={() => setDialog("refund")}>
          Catat dana dikembalikan
        </Button>
      )}
      {kinds.includes("link_courier") && (
        <Button className="min-h-10" disabled={busy} onClick={() => setDialog("link_courier")}>
          Isi nomor pesanan Biteship
        </Button>
      )}
      {kinds.includes("check_courier") && (
        <Button
          variant="outline"
          className="min-h-10"
          disabled={busy}
          onClick={() =>
            action.mutate(
              { id: order.id, kind: "check_courier" },
              {
                onSuccess: (next) =>
                  next.courier?.status === order.courier?.status
                    ? toast.info("Belum ada perubahan")
                    : toast.success("Status diperbarui"),
              }
            )
          }
        >
          Periksa status
        </Button>
      )}
      {kinds.includes("cancel_courier") && (
        <Button
          variant="outline"
          className="min-h-10"
          disabled={busy}
          onClick={() => setDialog("cancel_courier")}
        >
          Batalkan kurir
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

      {(Object.keys(CONFIRMS) as (keyof typeof CONFIRMS)[]).map((kind) => (
        <DynamicModal
          key={kind}
          open={dialog === kind}
          onOpenChange={close}
          title={CONFIRMS[kind].title}
          description={CONFIRMS[kind].description(order)}
          confirmLabel={CONFIRMS[kind].label}
          cancelLabel="Batal"
          variant={CONFIRMS[kind].danger ? "danger" : "default"}
          loading={busy}
          onConfirm={() =>
            action.mutate(
              { id: order.id, kind },
              { onSuccess: () => toast.success(CONFIRMS[kind].done), onSettled: close }
            )
          }
        />
      ))}
      <BookCourierModal order={order} open={dialog === "book"} onClose={close} action={action} />
      <LinkCourierModal
        order={order}
        open={dialog === "link_courier"}
        onClose={close}
        action={action}
      />
      <ShipOrderModal order={order} open={dialog === "ship"} onClose={close} action={action} />
      <CancelOrderModal
        order={order}
        open={dialog === "cancel" || dialog === "reject"}
        onClose={close}
        action={action}
      />
      <AcceptOrderModal order={order} open={dialog === "accept"} onClose={close} action={action} />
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

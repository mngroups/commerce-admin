"use client";

import { DynamicModal } from "@mono/ui";

import { formatRupiah } from "@/lib/money";
import { toast } from "@/lib/toast";

import type { useOrderAction } from "../hooks/use-orders";
import type { Order } from "../schema";
import { buyerRecord } from "./buyer-record";

/** "Terima pesanan" on a COD order: the stock is sold, and a courier can be booked next. */
export function AcceptOrderModal({
  order,
  open,
  onClose,
  action,
}: {
  order: Order;
  open: boolean;
  onClose: () => void;
  action: ReturnType<typeof useOrderAction>;
}) {
  const record = order.buyer_history ? `Nomor ini: ${buyerRecord(order.buyer_history)}. ` : "";
  return (
    <DynamicModal
      open={open}
      onOpenChange={onClose}
      title="Terima pesanan COD?"
      description={`${record}Stok dipotong, lalu pesan kurir. Kurir menagih ${formatRupiah(order.total)} ke pembeli.`}
      confirmLabel="Terima pesanan"
      cancelLabel="Batal"
      loading={action.isPending}
      onConfirm={() =>
        action.mutate(
          { id: order.id, kind: "accept" },
          { onSuccess: () => toast.success("Pesanan diterima"), onSettled: onClose }
        )
      }
    />
  );
}

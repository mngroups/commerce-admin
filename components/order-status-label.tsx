import type { OrderStatus } from "@mono/commerce";
import { StatusLabel, type StatusTone } from "@mono/ui";

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: "Menunggu pembayaran",
  paid: "Dibayar",
  processing: "Diproses",
  shipped: "Dikirim",
  completed: "Selesai",
  cancelled: "Dibatalkan",
  expired: "Kedaluwarsa",
  refunded: "Dikembalikan",
  awaiting_confirmation: "Perlu dikonfirmasi",
  returning: "Dikembalikan ke toko",
  returned: "Sudah kembali",
};

const TONE: Record<OrderStatus, StatusTone> = {
  pending_payment: "warning",
  paid: "info",
  processing: "info",
  shipped: "info",
  completed: "success",
  cancelled: "danger",
  expired: "default",
  refunded: "default",
  awaiting_confirmation: "warning",
  returning: "warning",
  returned: "default",
};

export function OrderStatusLabel({ status }: { status: OrderStatus }) {
  return <StatusLabel tone={TONE[status]}>{ORDER_STATUS_LABEL[status]}</StatusLabel>;
}

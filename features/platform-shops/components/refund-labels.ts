import type { RefundStatus } from "@mono/commerce";
import type { StatusTone } from "@mono/ui";

export const REFUND_LABEL: Record<RefundStatus, string> = {
  requested: "Sedang dikembalikan",
  succeeded: "Sudah dikembalikan",
  failed: "Gagal",
  manual: "Manual",
};

export const REFUND_TONE: Record<RefundStatus, StatusTone> = {
  requested: "info",
  succeeded: "success",
  failed: "danger",
  manual: "warning",
};

import { StatusLabel } from "@mono/ui";

import type { PlatformShop } from "../schema";

const REASONS = {
  operator: "operator",
  overdue: "telat bayar",
  ended: "langganan berakhir",
} as const;

/** Whether the shop is open, and if not, who closed it. */
export function ShopStatusBadge({
  status,
  reason,
}: {
  status: PlatformShop["status"];
  reason: PlatformShop["suspended_reason"];
}) {
  if (status === "active") return <StatusLabel tone="success">Aktif</StatusLabel>;
  return (
    <StatusLabel tone="danger">{reason ? `Nonaktif — ${REASONS[reason]}` : "Nonaktif"}</StatusLabel>
  );
}

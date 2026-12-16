"use client";

import { TabBar } from "@mono/ui";

import { ORDER_STATUS_LABEL } from "@/components/order-status-label";

import type { OrderStatus } from "../schema";

const ALL = "all";
type TabKey = OrderStatus | typeof ALL;

/** "Dikembalikan" is left out: a refund ends as a cancelled order the seller filters for. */
const TAB_STATUSES: OrderStatus[] = [
  "pending_payment",
  "paid",
  "processing",
  "shipped",
  "completed",
  "returning",
  "returned",
  "cancelled",
  "expired",
];

const ITEMS = [
  { key: ALL as TabKey, label: "Semua" },
  ...TAB_STATUSES.map((key) => ({ key: key as TabKey, label: ORDER_STATUS_LABEL[key] })),
];

export function OrderStatusTabs({
  status,
  onChange,
}: {
  status: OrderStatus | undefined;
  onChange: (status: OrderStatus | undefined) => void;
}) {
  return (
    <TabBar
      aria-label="Status pesanan"
      bleed
      items={ITEMS}
      active={status ?? ALL}
      onChange={(key) => onChange(key === ALL ? undefined : key)}
    />
  );
}

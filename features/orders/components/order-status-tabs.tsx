"use client";

import { TabBar } from "@mono/ui";

import { ORDER_STATUS_LABEL } from "@/components/order-status-label";

import type { OrderStatus } from "../schema";

const ALL = "all";
type TabKey = OrderStatus | typeof ALL;

/**
 * "Dikembalikan" is left out: a refund ends as a cancelled order the seller filters for.
 * COD orders waiting for the seller come first: they lapse after 24 hours.
 */
const TAB_STATUSES: OrderStatus[] = [
  "awaiting_confirmation",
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

const itemsFor = (toConfirm: number) => [
  { key: ALL as TabKey, label: "Semua" },
  ...TAB_STATUSES.map((key) => ({
    key: key as TabKey,
    label:
      key === "awaiting_confirmation" && toConfirm > 0
        ? `${ORDER_STATUS_LABEL[key]} (${toConfirm})`
        : ORDER_STATUS_LABEL[key],
  })),
];

export function OrderStatusTabs({
  status,
  onChange,
  toConfirm = 0,
}: {
  status: OrderStatus | undefined;
  onChange: (status: OrderStatus | undefined) => void;
  /** COD orders waiting for the seller, shown on their tab. */
  toConfirm?: number;
}) {
  return (
    <TabBar
      aria-label="Status pesanan"
      bleed
      items={itemsFor(toConfirm)}
      active={status ?? ALL}
      onChange={(key) => onChange(key === ALL ? undefined : key)}
    />
  );
}

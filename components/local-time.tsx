"use client";

import { useShopTimezone } from "@/features/shop/hooks/use-shop-settings";
import { formatDate, formatDateTime } from "@/lib/format";

/** An API timestamp as a date in the open shop's zone. */
export function LocalDate({ iso }: { iso: string }) {
  return <>{formatDate(iso, useShopTimezone())}</>;
}

/** An API timestamp as a date and time in the open shop's zone, with its label. */
export function LocalDateTime({ iso }: { iso: string }) {
  return <>{formatDateTime(iso, useShopTimezone())}</>;
}

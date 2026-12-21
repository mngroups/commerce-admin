import { formatIndonesianNumber } from "@mono/utils";

import { formatRupiah } from "./money";
import { type ShopTimezone, TIMEZONE_LABELS } from "./timezone";

/** A count (stock, orders, quota) with thousands separators: `1500` → "1.500". */
export function formatCount(n: number): string {
  return n < 0 ? `-${formatIndonesianNumber(-n)}` : formatIndonesianNumber(n);
}

/** "Rp 50.000 – Rp 75.000", or one price when the range is a single value. */
export function formatPriceRange(min: number, max: number): string {
  return min === max ? formatRupiah(min) : `${formatRupiah(min)} – ${formatRupiah(max)}`;
}

const DATE: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" };
const TIME: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" };

/** An API timestamp as a date in `tz`, e.g. "10 Des 2026". */
export function formatDate(iso: string, tz: ShopTimezone): string {
  return new Intl.DateTimeFormat("id-ID", { ...DATE, timeZone: tz }).format(new Date(iso));
}

/** An API timestamp in `tz` with its zone, e.g. "10 Des 2026, 10.00 WITA". */
export function formatDateTime(iso: string, tz: ShopTimezone): string {
  const text = new Intl.DateTimeFormat("id-ID", { ...DATE, ...TIME, timeZone: tz }).format(
    new Date(iso)
  );
  return `${text} ${TIMEZONE_LABELS[tz]}`;
}

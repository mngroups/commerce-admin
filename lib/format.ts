import { formatIndonesianNumber, formatWitaLocale } from "@mono/utils";

import { formatRupiah } from "./money";

/** A count (stock, orders, quota) with thousands separators: `1500` → "1.500". */
export function formatCount(n: number): string {
  return n < 0 ? `-${formatIndonesianNumber(-n)}` : formatIndonesianNumber(n);
}

/** "Rp 50.000 – Rp 75.000", or one price when the range is a single value. */
export function formatPriceRange(min: number, max: number): string {
  return min === max ? formatRupiah(min) : `${formatRupiah(min)} – ${formatRupiah(max)}`;
}

/** An API timestamp as a WITA date, e.g. "10 Des 2026". */
export function formatDate(iso: string): string {
  return formatWitaLocale(new Date(iso), { day: "numeric", month: "short", year: "numeric" });
}

/** An API timestamp in WITA, e.g. "10 Des 2026, 10.00". */
export function formatDateTime(iso: string): string {
  return formatWitaLocale(new Date(iso), {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

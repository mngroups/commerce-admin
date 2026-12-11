import type { StockMovementType } from "@mono/commerce";
import { formatCount } from "@/lib/format";

export const MOVEMENT_LABEL: Record<StockMovementType, string> = {
  receive: "Masuk",
  sale: "Terjual",
  reserve: "Dipesan",
  release: "Dilepas",
  return: "Retur",
  adjust: "Koreksi",
};

/** Types that take stock out (or hold it); their qty is stored positive. */
const OUTGOING: ReadonlySet<StockMovementType> = new Set(["sale", "reserve"]);

/** "+10", "−1": the API stores qty positive except for `adjust`, which carries its own sign. */
export function signedQty(type: StockMovementType, qty: number): string {
  const value = type === "adjust" ? qty : OUTGOING.has(type) ? -Math.abs(qty) : Math.abs(qty);
  return value < 0 ? `−${formatCount(Math.abs(value))}` : `+${formatCount(value)}`;
}

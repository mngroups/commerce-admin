import { formatIndonesianNumber } from "@mono/utils";
import { z } from "zod";

/** `1250000` → `"Rp 1.250.000"`, `-24500` → `"−Rp 24.500"`. Money is integer rupiah everywhere. */
export function formatRupiah(amount: number): string {
  const text = `Rp ${formatIndonesianNumber(Math.abs(amount))}`;
  return amount < 0 ? `−${text}` : text;
}

/**
 * Reads what a seller types or pastes ("1.500.000", "Rp 1.500.000", "1500000") as integer
 * rupiah. Anything else (decimals, negatives, letters, empty, past the safe integer range)
 * is `null`, so a float or NaN never reaches the API.
 */
export function parseRupiah(input: string): number | null {
  const digits = input
    .replace(/^\s*Rp\s*/i, "")
    .replace(/\./g, "")
    .trim();
  if (!/^\d+$/.test(digits)) return null;
  const value = Number(digits);
  return Number.isSafeInteger(value) ? value : null;
}

export const RUPIAH_MESSAGE = "Masukkan angka rupiah";

/** A form field holding typed rupiah text, parsed to an integer. */
export const rupiahField = z.string().transform((value, ctx) => {
  const parsed = parseRupiah(value);
  if (parsed === null) {
    ctx.addIssue({ code: "custom", message: RUPIAH_MESSAGE });
    return z.NEVER;
  }
  return parsed;
});

/** Like `rupiahField`, but an empty input means "none" (`null`), e.g. a compare-at price. */
export const optionalRupiahField = z.string().transform((value, ctx) => {
  if (value.trim() === "") return null;
  const parsed = parseRupiah(value);
  if (parsed === null) {
    ctx.addIssue({ code: "custom", message: RUPIAH_MESSAGE });
    return z.NEVER;
  }
  return parsed;
});

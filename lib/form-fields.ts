import { z } from "zod";

/**
 * A typed whole number, plain ("1500") or with thousands separators as a thousands input
 * shows it ("1.500"); an optional leading minus. Anything else is `NaN`.
 */
export function parseWholeNumber(value: string): number {
  const text = value.trim();
  return /^-?(\d+|\d{1,3}(\.\d{3})+)$/.test(text) ? Number(text.replace(/\./g, "")) : Number.NaN;
}

/**
 * A form field holding typed digits, parsed to an integer within `[min, max]`. Inputs stay
 * strings in the form (so an empty field is representable); the API gets a number.
 */
export function intField({ min, max, message }: { min?: number; max?: number; message: string }) {
  return z.string().transform((value, ctx) => {
    const n = parseWholeNumber(value);
    if (
      !Number.isSafeInteger(n) ||
      (min !== undefined && n < min) ||
      (max !== undefined && n > max)
    ) {
      ctx.addIssue({ code: "custom", message });
      return z.NEVER;
    }
    return n;
  });
}

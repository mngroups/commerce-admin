import { z } from "zod";

/**
 * A form field holding typed digits, parsed to an integer within `[min, max]`. Inputs stay
 * strings in the form (so an empty field is representable); the API gets a number.
 */
export function intField({ min, max, message }: { min?: number; max?: number; message: string }) {
  return z.string().transform((value, ctx) => {
    const text = value.trim();
    const n = /^-?\d+$/.test(text) ? Number(text) : Number.NaN;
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

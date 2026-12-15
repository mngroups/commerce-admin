import { z } from "zod";

import { parseWholeNumber } from "@/lib/form-fields";

export const AMOUNT_MESSAGE = "Nominal bukan nol, boleh minus (mis. -50.000)";

/** An operator's manual line on a draft: a signed rupiah amount (a discount is negative). */
export const adjustmentSchema = z.object({
  description: z.string().trim().min(1, "Keterangan wajib diisi").max(200, "Maksimal 200 karakter"),
  amount: z.string().transform((value, ctx) => {
    const n = parseWholeNumber(value.replace(/^Rp\s*/i, ""));
    if (!Number.isSafeInteger(n) || n === 0) {
      ctx.addIssue({ code: "custom", message: AMOUNT_MESSAGE });
      return z.NEVER;
    }
    return n;
  }),
});
export type AdjustmentInput = z.input<typeof adjustmentSchema>;
export type Adjustment = z.output<typeof adjustmentSchema>;

import { z } from "zod";

import type { PlanCode } from "@/features/plan/schema";
import { parseRupiah, rupiahField } from "@/lib/money";

/** The API's limits on the extra lines of a setup invoice. */
export const MAX_EXTRAS = 10;
const MIN_AMOUNT = 1000;
const MAX_AMOUNT = 1_000_000_000;
export const AMOUNT_MESSAGE = "Rp 1.000 sampai Rp 1.000.000.000";

export const setupInvoiceFormSchema = z.object({
  split: z.boolean(),
  extras: z
    .array(
      z.object({
        description: z
          .string()
          .trim()
          .min(1, "Keterangan wajib diisi")
          .max(160, "Maksimal 160 karakter"),
        amount: rupiahField.refine((n) => n >= MIN_AMOUNT && n <= MAX_AMOUNT, AMOUNT_MESSAGE),
      })
    )
    .max(MAX_EXTRAS),
});
export type SetupInvoiceFormInput = z.input<typeof setupInvoiceFormSchema>;
export type SetupInvoiceFormOutput = z.output<typeof setupInvoiceFormSchema>;

/** The common extras; SEO text for a product list comes only from Tumbuh. */
export function extraPresets(planCode: PlanCode) {
  return [
    { label: "50 produk", description: "Tambahan 50 produk", amount: 250_000 },
    ...(planCode === "mulai"
      ? []
      : [{ label: "Teks SEO 50 produk", description: "Teks SEO 50 produk", amount: 150_000 }]),
    { label: "Revisi 1 putaran", description: "Revisi 1 putaran", amount: 250_000 },
  ];
}

/**
 * What the API will bill (the agreed price plus the extras, unreadable amounts left out) and,
 * split 50/50, both halves. The API halves line by line and alternates the odd rupiah, starting
 * with the first draft, so the halves are always the total rounded up and down.
 */
export function setupTotals(base: number, amounts: string[]) {
  const total = amounts.reduce((sum, amount) => sum + (parseRupiah(amount) ?? 0), base);
  return { total, halves: [Math.ceil(total / 2), Math.floor(total / 2)] as const };
}

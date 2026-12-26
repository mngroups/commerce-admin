import { z } from "zod";

import { INVOICE_KINDS, type INVOICE_STATUSES, invoiceSchema } from "@/features/billing/schema";

/** The operator's invoice has the seller's shape (shop name included). */
export const platformInvoiceSchema = invoiceSchema;
export const platformInvoiceListSchema = z.object({
  items: z.array(platformInvoiceSchema),
  total: z.number(),
});
export type PlatformInvoiceList = z.infer<typeof platformInvoiceListSchema>;
export type PlatformInvoiceStatus = (typeof INVOICE_STATUSES)[number];
export type PlatformInvoiceListParams = {
  page: number;
  page_size: number;
  status?: PlatformInvoiceStatus;
  period?: string;
  kind?: (typeof INVOICE_KINDS)[number];
};

/** GET /v1/platform/billing/attention: what operators should act on. */
export const attentionSchema = z.object({
  trials_ended: z.array(
    z.object({
      shop_id: z.string(),
      shop_name: z.string(),
      plan_code: z.string(),
      trial_ended_at: z.string(),
    })
  ),
  overdue: z.array(
    z.object({
      invoice_id: z.string(),
      number: z.string(),
      /** Missing from an older API. */
      kind: z.enum(INVOICE_KINDS).optional(),
      shop_id: z.string(),
      shop_name: z.string(),
      total: z.number(),
      due_at: z.string(),
      days_overdue: z.number(),
    })
  ),
});
export type Attention = z.infer<typeof attentionSchema>;

/** POST /v1/platform/billing/drafts. */
export const draftResultSchema = z.object({
  created: z.number(),
  updated: z.number(),
  skipped: z.number(),
});
export type DraftResult = z.infer<typeof draftResultSchema>;

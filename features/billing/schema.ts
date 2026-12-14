import type { StatusTone } from "@mono/ui";
import { z } from "zod";

export const INVOICE_STATUSES = ["draft", "issued", "paid", "void"] as const;
export const LINE_KINDS = ["subscription", "setup", "mall_fee", "adjustment"] as const;

/** One charge on an invoice. */
export const invoiceLineSchema = z.object({
  id: z.string(),
  kind: z.enum(LINE_KINDS),
  description: z.string(),
  quantity: z.number(),
  amount: z.number(),
  created_by: z.string(),
});

/** GET /v1/shop/billing/invoices item and GET /v1/shop/billing/invoices/{id}. */
export const invoiceSchema = z.object({
  id: z.string(),
  shop_id: z.string(),
  shop_name: z.string(),
  /** Billing month, "YYYY-MM". */
  period: z.string(),
  number: z.string(),
  status: z.enum(INVOICE_STATUSES),
  total: z.number(),
  due_at: z.string().nullable(),
  issued_at: z.string().nullable(),
  paid_at: z.string().nullable(),
  payment_url: z.string().nullable(),
  lines: z.array(invoiceLineSchema),
});
export const invoiceListSchema = z.object({ items: z.array(invoiceSchema), total: z.number() });

export type InvoiceLine = z.infer<typeof invoiceLineSchema>;
export type Invoice = z.infer<typeof invoiceSchema>;
export type InvoiceList = z.infer<typeof invoiceListSchema>;
export type InvoiceListParams = { page: number; page_size: number };

// ── Display ────────────────────────────────────────────────────────────────

export const LINE_KIND_LABELS: Record<InvoiceLine["kind"], string> = {
  subscription: "Langganan",
  setup: "Biaya setup",
  mall_fee: "Fee mall",
  adjustment: "Penyesuaian",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** "2026-12" → "Des 2026". */
export function periodText(period: string): string {
  const [year, month] = period.split("-");
  return `${MONTHS[Number(month) - 1]} ${year}`;
}

/** Where the invoice stands for the seller; an issued one past its due date reads "Terlambat". */
export function invoiceStatus(
  inv: Pick<Invoice, "status" | "due_at">,
  now = Date.now()
): { label: string; tone: StatusTone } {
  switch (inv.status) {
    case "issued":
      return inv.due_at !== null && Date.parse(inv.due_at) < now
        ? { label: "Terlambat", tone: "danger" }
        : { label: "Belum dibayar", tone: "warning" };
    case "paid":
      return { label: "Lunas", tone: "success" };
    case "void":
      return { label: "Dibatalkan", tone: "default" };
    default:
      return { label: "Draf", tone: "default" };
  }
}

/** Only an issued invoice with an https payment link can be paid from the admin. */
export function canPay(inv: Pick<Invoice, "status" | "payment_url">): boolean {
  return inv.status === "issued" && /^https:\/\//.test(inv.payment_url ?? "");
}

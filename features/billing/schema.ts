import type { StatusTone } from "@mono/ui";
import { z } from "zod";

import { snapPopupSchema } from "@/lib/payments/snap";

export const INVOICE_STATUSES = ["draft", "issued", "paid", "void"] as const;
export const LINE_KINDS = ["subscription", "setup", "mall_fee", "adjustment", "addon"] as const;
/** `monthly`: the period bill; `addon`: one add-on purchase; `upfront`: setup, paid up front. */
export const INVOICE_KINDS = ["monthly", "addon", "upfront"] as const;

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
  kind: z.enum(INVOICE_KINDS),
  /** The add-on purchase an add-on invoice pays for; null on monthly invoices. */
  addon_purchase_id: z.string().nullable(),
  number: z.string(),
  status: z.enum(INVOICE_STATUSES),
  total: z.number(),
  due_at: z.string().nullable(),
  issued_at: z.string().nullable(),
  paid_at: z.string().nullable(),
  payment_url: z.string().nullable(),
  /** Opens Midtrans Snap in a popup; null keeps the hosted page. */
  popup: snapPopupSchema,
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
  addon: "Add-on",
};

export const INVOICE_KIND_LABELS: Record<Invoice["kind"], string> = {
  monthly: "Bulanan",
  addon: "Add-on",
  upfront: "Di muka",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** "2026-12" → "Des 2026". */
export function periodText(period: string): string {
  const [year, month] = period.split("-");
  return `${MONTHS[Number(month) - 1]} ${year}`;
}

/** What the invoice is for: its month, or the add-on or setup it pays for. */
export function subjectText(inv: Pick<Invoice, "kind" | "period" | "lines">): string {
  if (inv.kind === "addon") {
    return inv.lines.find((l) => l.kind === "addon")?.description ?? LINE_KIND_LABELS.addon;
  }
  if (inv.kind === "upfront") {
    return inv.lines.find((l) => l.kind === "setup")?.description ?? "Tagihan di muka";
  }
  return periodText(inv.period);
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

/** Operators: an issued invoice has a usable (https) payment link. */
export function hasPayLink(inv: Pick<Invoice, "status" | "payment_url">): boolean {
  return inv.status === "issued" && /^https:\/\//.test(inv.payment_url ?? "");
}

/** Sellers: any issued invoice can be paid, since "Bayar" asks the API for a live link first. */
export function canPay(inv: Pick<Invoice, "status">): boolean {
  return inv.status === "issued";
}

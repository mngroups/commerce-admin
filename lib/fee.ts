import type { StatusTone } from "@mono/ui";
import { z } from "zod";

import type { SubscriptionStatus } from "@/features/plan/schema";

export const SUBSCRIPTION_STATUS_LABELS: Record<
  SubscriptionStatus,
  { label: string; tone: StatusTone }
> = {
  setup: { label: "Penyiapan", tone: "info" },
  trial: { label: "Uji coba", tone: "info" },
  active: { label: "Aktif", tone: "success" },
  past_due: { label: "Menunggak", tone: "warning" },
  cancelled: { label: "Dibatalkan", tone: "default" },
};

/** 150 bps → "1,5 %". */
export function formatFeeBps(bps: number): string {
  return `${(bps / 100).toLocaleString("id-ID", { maximumFractionDigits: 2 })} %`;
}

export const FEE_MESSAGE = "Fee 0–100 %, maksimal 2 desimal";

/** A typed percent ("1,5" or "1.5") → bps; empty → null (no override). */
export const feePercentField = z.string().transform((value, ctx): number | null => {
  const text = value.trim().replace(",", ".");
  if (text === "") return null;
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(text) || Number(text) > 100) {
    ctx.addIssue({ code: "custom", message: FEE_MESSAGE });
    return z.NEVER;
  }
  return Math.round(Number(text) * 100);
});

/** A fee override as the percent text its form field edits; null (follow the plan) is empty. */
export const feeBpsToText = (bps: number | null): string =>
  bps === null ? "" : (bps / 100).toLocaleString("id-ID", { maximumFractionDigits: 2 });

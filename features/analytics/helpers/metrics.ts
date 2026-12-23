import { AI_OPERATOR_LABELS } from "@mono/commerce";
import { formatIndonesianNumber } from "@mono/utils";

import type { Analytics, AnalyticsMetric } from "../schema";

export type Delta =
  | { direction: "neutral"; text: null }
  | { direction: "up" | "down" | "flat"; text: string };

const pct = (n: number) => `${formatIndonesianNumber(Math.abs(n), { maximumFractionDigits: 1 })}%`;

/**
 * The change against the previous period: `+17,5%`, `−50%`, `0%`. Neutral (no text) when the
 * previous period is 0, since there is nothing to compare with.
 */
export function delta({ value, previous }: AnalyticsMetric): Delta {
  if (previous === 0) return { direction: "neutral", text: null };
  const change = ((value - previous) / previous) * 100;
  if (change === 0) return { direction: "flat", text: "0%" };
  return change < 0
    ? { direction: "down", text: `−${pct(change)}` }
    : { direction: "up", text: `+${pct(change)}` };
}

/** A rate's change in percentage points (`+1,2 poin`); neutral when the previous rate is 0. */
export function rateDelta({ value, previous }: AnalyticsMetric): Delta {
  if (previous === 0) return { direction: "neutral", text: null };
  const points = (value - previous) * 100;
  const text = `${formatIndonesianNumber(Math.abs(points), { maximumFractionDigits: 1 })} poin`;
  if (points === 0) return { direction: "flat", text: "0 poin" };
  return points < 0
    ? { direction: "down", text: `−${text}` }
    : { direction: "up", text: `+${text}` };
}

/** A fraction 0..1 as a percentage: 0.0234 → "2,3%". */
export function formatRate(fraction: number): string {
  return `${formatIndonesianNumber(fraction * 100, { maximumFractionDigits: 1 })}%`;
}

/** `part / whole` as a percentage capped at 100, or null when `whole` is 0. */
export function share(part: number, whole: number): number | null {
  return whole > 0 ? Math.min(100, (part / whole) * 100) : null;
}

/** A share from `share` for display: "42,5%", or "—" when there is none. */
export function formatShare(value: number | null): string {
  return value === null ? "—" : pct(value);
}

export type FunnelStep = {
  key: keyof Analytics["funnel"];
  label: string;
  count: number;
  /** Share of the first step (all sessions), null when there were none. */
  ofStart: number | null;
  /** Share of the step before; null for the first step or when the step before is 0. */
  ofPrevious: number | null;
};

const FUNNEL: { key: keyof Analytics["funnel"]; label: string }[] = [
  { key: "sessions", label: "Kunjungan" },
  { key: "product_views", label: "Lihat produk" },
  { key: "add_to_cart", label: "Keranjang" },
  { key: "checkout", label: "Checkout" },
  { key: "paid", label: "Dibayar" },
];

/** Kunjungan → Lihat produk → Keranjang → Checkout → Dibayar, each with its share. */
export function funnelSteps(funnel: Analytics["funnel"]): FunnelStep[] {
  const start = funnel.sessions;
  return FUNNEL.map(({ key, label }, i) => ({
    key,
    label,
    count: funnel[key],
    ofStart: share(funnel[key], start),
    ofPrevious: i === 0 ? null : share(funnel[key], funnel[FUNNEL[i - 1].key]),
  }));
}

/**
 * The day tracking began when it falls after the range's first day (so the range is only partly
 * tracked), else null. Both are YYYY-MM-DD in the shop's zone, so they compare as strings.
 */
export function partialTrackingSince(data: Analytics): string | null {
  const first = data.daily[0]?.date;
  if (!data.tracking_since || !first) return null;
  return data.tracking_since > first ? data.tracking_since : null;
}

/** True while the shop has no visits or sales at all in the period. */
export function isEmpty(data: Analytics): boolean {
  return Object.values(data.totals).every((m) => m.value === 0);
}

const SOURCE_LABELS: Record<string, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  google: "Google",
  ai: "AI (ChatGPT, Perplexity, dll.)",
  whatsapp: "WhatsApp",
  direct: "Langsung",
  other: "Lainnya",
};

const DEVICE_LABELS: Record<string, string> = {
  mobile: "Ponsel",
  tablet: "Tablet",
  desktop: "Komputer",
  other: "Lainnya",
};

const label = (labels: Record<string, string>, key: string) => labels[key] ?? key;

const PAGE_KIND_LABELS: Record<string, string> = {
  home: "Beranda",
  product: "Produk",
  category: "Kategori",
  info: "Info toko",
  other: "Lainnya",
};

export const sourceLabel = (source: string) => label(SOURCE_LABELS, source);
export const deviceLabel = (device: string) => label(DEVICE_LABELS, device);

/** A crawled page kind as the seller reads it; an unknown kind is shown as "Lainnya". */
export const pageKindLabel = (kind: string) => PAGE_KIND_LABELS[kind] ?? PAGE_KIND_LABELS.other;

/** An AI crawler operator's name; an unknown operator is shown as it came. */
export const operatorLabel = (operator: string) =>
  (AI_OPERATOR_LABELS as Record<string, string>)[operator] ?? operator;

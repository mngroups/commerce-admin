/**
 * The "Bantuan" report: what the seller answers, what the admin adds, and the WhatsApp link that
 * carries both. Pure functions only, so the message format is tested without a browser. The line
 * order follows the support SOP's report form (docs/flowkind-labs/sop, template 5.1).
 */

/** Server config for the button (lib/env.ts `getSupportConfig`). */
export type SupportConfig = { whatsapp: string; hours: string | null };

export type SupportKind = "critical" | "high" | "normal";
export type SupportAffected = "all" | "some" | "admin";

export const KIND_OPTIONS: { value: SupportKind; label: string }[] = [
  { value: "critical", label: "Toko atau checkout tidak bisa dipakai pembeli" },
  { value: "high", label: "Pesanan, pembayaran, ongkir, stok, atau notifikasi bermasalah" },
  { value: "normal", label: "Pertanyaan, tampilan, atau permintaan perubahan" },
];

export const AFFECTED_OPTIONS: { value: SupportAffected; label: string }[] = [
  { value: "all", label: "Semua pembeli" },
  { value: "some", label: "Sebagian pembeli" },
  { value: "admin", label: "Hanya saya di admin" },
];

const LEVEL: Record<SupportKind, string> = { critical: "Kritis", high: "Tinggi", normal: "Biasa" };

/** Whether "Siapa yang terdampak?" is asked: not for a question or a change request. */
export const asksAffected = (kind: SupportKind | undefined) =>
  kind === "critical" || kind === "high";

export type SupportInput = {
  kind: SupportKind;
  affected?: SupportAffected;
  story: string;
  orderNumber: string;
};

/** What the admin knows without asking. Never buyer data: links and ids only. */
export type SupportContext = {
  shopName: string | null;
  shopId: string | null;
  page: string;
  time: string;
  device: string;
  version: string;
  reporter: string;
};

/** Longer `wa.me` links fail to open on some phones. */
export const SUPPORT_URL_LIMIT = 4000;

export function supportLink(number: string, message: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

function lines(input: SupportInput, context: SupportContext, story: string): string {
  const shop = context.shopName
    ? `${context.shopName}${context.shopId ? ` (${context.shopId.slice(0, 8)})` : ""}`
    : "-";
  const affected = AFFECTED_OPTIONS.find((o) => o.value === input.affected)?.label;
  return [
    `[Bantuan Omza] Tingkat: ${LEVEL[input.kind]}`,
    `Toko: ${shop}`,
    asksAffected(input.kind) && affected ? `Terdampak: ${affected}` : null,
    `Kejadian: ${story}`,
    `Nomor pesanan: ${input.orderNumber.trim() || "-"}`,
    `Halaman: ${context.page}`,
    `Waktu: ${context.time}`,
    `Perangkat: ${context.device}`,
    `Versi admin: ${context.version}`,
    `Pelapor: ${context.reporter}`,
  ]
    .filter((line) => line !== null)
    .join("\n");
}

/**
 * The report text. With `number`, a story too long for the link is cut, with "…", to the most
 * that keeps the whole `wa.me` link within SUPPORT_URL_LIMIT; every other line stays whole.
 */
export function buildSupportMessage(
  input: SupportInput,
  context: SupportContext,
  number?: string
): string {
  const story = input.story.trim();
  const full = lines(input, context, story);
  if (!number || supportLink(number, full).length <= SUPPORT_URL_LIMIT) return full;
  const fits = (n: number) =>
    supportLink(number, lines(input, context, `${story.slice(0, n).trimEnd()}…`)).length <=
    SUPPORT_URL_LIMIT;
  let low = 0;
  let high = story.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (fits(mid)) low = mid;
    else high = mid - 1;
  }
  return lines(input, context, `${story.slice(0, low).trimEnd()}…`);
}

/** Digits only, international form starting with 62; anything else is null (button hidden). */
export function normalizeSupportNumber(raw: string | undefined): string | null {
  const digits = (raw ?? "").replace(/[\s+\-()]/g, "");
  return /^62\d{8,13}$/.test(digits) ? digits : null;
}

/** The page without its query or hash: search words and filters typed by the seller stay out. */
export function pageAddress(href: string): string {
  const url = new URL(href);
  return `${url.origin}${url.pathname}`;
}

const BROWSERS: [RegExp, string][] = [
  [/SamsungBrowser\//, "Samsung Internet"],
  [/Edg(A|iOS)?\//, "Edge"],
  [/OPR\/|Opera/, "Opera"],
  [/Firefox\/|FxiOS\//, "Firefox"],
  [/Chrome\/|CriOS\//, "Chrome"],
  [/Safari\//, "Safari"],
];

const SYSTEMS: [RegExp, string][] = [
  [/Android/, "Android"],
  [/iPhone|iPad|iPod/, "iOS"],
  [/Windows/, "Windows"],
  [/Mac OS X|Macintosh/, "macOS"],
  [/Linux|X11/, "Linux"],
];

const pick = (table: [RegExp, string][], ua: string) =>
  table.find(([pattern]) => pattern.test(ua))?.[1];

/** A short device line such as "Chrome di Android, layar 390px", not the raw user agent. */
export function deviceLabel(userAgent: string, width: number): string {
  const browser = pick(BROWSERS, userAgent) ?? "Peramban lain";
  const system = pick(SYSTEMS, userAgent) ?? "sistem lain";
  return `${browser} di ${system}, layar ${width}px`;
}

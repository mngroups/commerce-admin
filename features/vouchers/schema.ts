import type { StatusTone } from "@mono/ui";
import { z } from "zod";
import { parseWholeNumber } from "@/lib/form-fields";
import { formatCount } from "@/lib/format";
import { formatRupiah, parseRupiah, RUPIAH_MESSAGE } from "@/lib/money";
import { offsetMs, type ShopTimezone } from "@/lib/timezone";

export const VOUCHER_KINDS = ["percent", "fixed"] as const;
export type VoucherKind = (typeof VOUCHER_KINDS)[number];

/** GET /v1/vouchers item; also what create and update answer with. */
export const voucherSchema = z.object({
  id: z.string(),
  code: z.string(),
  kind: z.enum(VOUCHER_KINDS),
  value: z.number(),
  max_discount: z.number().nullable(),
  min_spend: z.number(),
  quota: z.number().nullable(),
  per_buyer_limit: z.number(),
  used_count: z.number(),
  starts_at: z.string(),
  ends_at: z.string(),
  active: z.boolean(),
});
export const voucherListSchema = z.object({ items: z.array(voucherSchema), total: z.number() });

export type Voucher = z.infer<typeof voucherSchema>;
export type VoucherList = z.infer<typeof voucherListSchema>;
export type VoucherListParams = { page: number; page_size: number };
export type VoucherBody = Omit<Voucher, "id" | "used_count">;
/** PATCH has no `code`: a code is fixed once buyers may have it. */
export type VoucherPatch = Partial<Omit<VoucherBody, "code">>;

// ── Display ────────────────────────────────────────────────────────────────

/** "10% maks Rp 20.000", "10%" or "Rp 15.000". */
export function discountText(v: Pick<Voucher, "kind" | "value" | "max_discount">): string {
  if (v.kind === "fixed") return formatRupiah(v.value);
  return v.max_discount === null
    ? `${v.value}%`
    : `${v.value}% maks ${formatRupiah(v.max_discount)}`;
}

/** "3 / 100", or "3 / ∞" without a quota. */
export function usageText(v: Pick<Voucher, "used_count" | "quota">): string {
  return `${formatCount(v.used_count)} / ${v.quota === null ? "∞" : formatCount(v.quota)}`;
}

/** Where the voucher stands now. An ended voucher reads "Berakhir" even when switched off. */
export function voucherStatus(
  v: Pick<Voucher, "active" | "starts_at" | "ends_at">,
  now = Date.now()
): { label: string; tone: StatusTone } {
  if (Date.parse(v.ends_at) < now) return { label: "Berakhir", tone: "warning" };
  if (!v.active) return { label: "Nonaktif", tone: "default" };
  if (Date.parse(v.starts_at) > now) return { label: "Belum mulai", tone: "info" };
  return { label: "Aktif", tone: "success" };
}

// ── Period (whole days in the shop's zone) ──────────────────────────────────

const DAY_MS = 24 * 60 * 60 * 1000;

export type Period = { from: string; to: string };

const dayStartUtc = (key: string, tz: ShopTimezone) => {
  const [y, m, d] = key.split("-").map(Number);
  return Date.UTC(y, m - 1, d) - offsetMs(tz);
};

/** The calendar day ("YYYY-MM-DD") an instant falls on in `tz`. */
export function localDayKey(instant: number | string, tz: ShopTimezone): string {
  const ms = typeof instant === "string" ? Date.parse(instant) : instant;
  return new Date(ms + offsetMs(tz)).toISOString().slice(0, 10);
}

/** `from` 00:00 to the last millisecond of `to`, both in `tz`. */
export function periodToIso(
  { from, to }: Period,
  tz: ShopTimezone
): { starts_at: string; ends_at: string } {
  return {
    starts_at: new Date(dayStartUtc(from, tz)).toISOString(),
    ends_at: new Date(dayStartUtc(to, tz) + DAY_MS - 1).toISOString(),
  };
}

export function periodFromIso(startsAt: string, endsAt: string, tz: ShopTimezone): Period {
  return { from: localDayKey(startsAt, tz), to: localDayKey(endsAt, tz) };
}

/** Today in `tz` through `days` days later. */
export function defaultPeriod(tz: ShopTimezone, days = 30, now = Date.now()): Period {
  return { from: localDayKey(now, tz), to: localDayKey(now + days * DAY_MS, tz) };
}

// ── Form ───────────────────────────────────────────────────────────────────

/** A non-negative whole number, separators allowed. */
const intOf = (text: string) => {
  const n = parseWholeNumber(text);
  return n < 0 ? Number.NaN : n;
};
const inRange = (n: number, min: number, max: number) =>
  Number.isSafeInteger(n) && n >= min && n <= max;

export const voucherFormSchema = z
  .object({
    code: z.string(),
    kind: z.enum(VOUCHER_KINDS),
    value: z.string(),
    max_discount: z.string(),
    min_spend: z.string(),
    quota: z.string(),
    per_buyer_limit: z.string(),
    period: z.object({ from: z.string(), to: z.string() }).nullable(),
    active: z.boolean(),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", message, path: [path] });
    const code = v.code.trim().toUpperCase();
    if (code.length < 3 || code.length > 32) issue("code", "Kode 3–32 karakter");
    else if (!/^[A-Z0-9]+$/.test(code)) issue("code", "Kode hanya huruf dan angka");

    if (v.kind === "percent") {
      if (!inRange(intOf(v.value), 1, 100)) issue("value", "Persen 1–100");
      if (v.max_discount.trim() && parseRupiah(v.max_discount) === null) {
        issue("max_discount", RUPIAH_MESSAGE);
      }
    } else {
      const value = parseRupiah(v.value);
      if (value === null) issue("value", RUPIAH_MESSAGE);
      else if (value < 1) issue("value", "Minimal Rp 1");
    }
    if (parseRupiah(v.min_spend) === null) issue("min_spend", RUPIAH_MESSAGE);
    if (v.quota.trim() && !inRange(intOf(v.quota), 1, Number.MAX_SAFE_INTEGER)) {
      issue("quota", "Kuota minimal 1, kosongkan jika tanpa batas");
    }
    if (!inRange(intOf(v.per_buyer_limit), 1, 100)) {
      issue("per_buyer_limit", "Batas per pembeli 1–100");
    }
    if (!v.period) issue("period", "Pilih periode voucher");
    else if (v.period.to < v.period.from) {
      issue("period", "Tanggal selesai harus setelah tanggal mulai");
    }
  });
export type VoucherFormInput = z.input<typeof voucherFormSchema>;

/** Form values (already valid) → the API body. A fixed voucher carries no cap. */
export function toVoucherBody(v: VoucherFormInput, tz: ShopTimezone): VoucherBody {
  const percent = v.kind === "percent";
  return {
    code: v.code.trim().toUpperCase(),
    kind: v.kind,
    value: percent ? intOf(v.value) : (parseRupiah(v.value) as number),
    max_discount: percent && v.max_discount.trim() ? parseRupiah(v.max_discount) : null,
    min_spend: parseRupiah(v.min_spend) as number,
    quota: v.quota.trim() ? intOf(v.quota) : null,
    per_buyer_limit: intOf(v.per_buyer_limit),
    ...periodToIso(v.period as Period, tz),
    active: v.active,
  };
}

export const EMPTY_VOUCHER_FORM = (tz: ShopTimezone): VoucherFormInput => ({
  code: "",
  kind: "percent",
  value: "",
  max_discount: "",
  min_spend: "0",
  quota: "",
  per_buyer_limit: "1",
  period: defaultPeriod(tz),
  active: true,
});

export function voucherToForm(v: Voucher, tz: ShopTimezone): VoucherFormInput {
  const rupiah = (n: number) => String(n);
  return {
    code: v.code,
    kind: v.kind,
    value: String(v.value),
    max_discount: v.max_discount === null ? "" : rupiah(v.max_discount),
    min_spend: rupiah(v.min_spend),
    quota: v.quota === null ? "" : String(v.quota),
    per_buyer_limit: String(v.per_buyer_limit),
    period: periodFromIso(v.starts_at, v.ends_at, tz),
    active: v.active,
  };
}

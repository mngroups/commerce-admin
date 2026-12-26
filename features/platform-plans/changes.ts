import { PLAN_FEATURES } from "@mono/commerce";

import { formatFeeBps } from "@/lib/fee";
import { formatCount } from "@/lib/format";
import { formatRupiah } from "@/lib/money";

/** Who a change reaches: new subscriptions, the plan's current shops, or the plan on sale. */
export type ChangeGroup = "price" | "shops" | "sale";

export type ChangeLine = {
  key: string;
  group: ChangeGroup;
  label: string;
  from: string;
  to: string;
};

type Field = {
  group: ChangeGroup;
  label: string;
  /** The value in words; null when it is not of the field's type. */
  text: (value: unknown) => string | null;
};

const rupiah = (v: unknown) => (typeof v === "number" ? formatRupiah(v) : null);
const yearly = (v: unknown) => (v === null ? "Tidak diisi (di proposal)" : rupiah(v));
const yesNo = (v: unknown) => (typeof v === "boolean" ? (v ? "Ya" : "Tidak") : null);
const onSale = (v: unknown) => (typeof v === "boolean" ? (v ? "Dijual" : "Tidak dijual") : null);
const fee = (v: unknown) => (typeof v === "number" ? formatFeeBps(v) : null);
const count = (v: unknown) => {
  if (v === null) return "Tanpa batas";
  return typeof v === "number" ? formatCount(v) : null;
};

const FIELDS: Record<string, Field> = {
  monthly_price: { group: "price", label: "Harga bulanan", text: rupiah },
  annual_price: { group: "price", label: "Harga tahunan", text: yearly },
  setup_price: { group: "price", label: "Biaya setup", text: rupiah },
  price_from: { group: "price", label: "Harga langganan “mulai dari”", text: yesNo },
  setup_from: { group: "price", label: "Biaya setup “mulai dari”", text: yesNo },
  active: { group: "sale", label: "Status penjualan", text: onSale },
  recommended: { group: "sale", label: "Direkomendasikan", text: yesNo },
  mall_fee_bps: { group: "shops", label: "Fee mall", text: fee },
};

const LIMIT_FIELDS: Record<string, Field> = {
  max_products: { group: "shops", label: "Batas produk", text: count },
  max_staff: { group: "shops", label: "Batas akun admin", text: count },
  themes: { group: "shops", label: "Batas tema", text: count },
  ...Object.fromEntries(
    PLAN_FEATURES.map((f) => [f.key, { group: "shops", label: f.label, text: yesNo } as Field])
  ),
};

const record = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};

function linesOf(
  fields: Record<string, Field>,
  before: Record<string, unknown>,
  after: Record<string, unknown>
): ChangeLine[] {
  return Object.entries(fields).flatMap(([key, field]) => {
    if (!(key in after)) return [];
    const from = field.text(before[key]);
    const to = field.text(after[key]);
    if (from === null || to === null) return [];
    return [{ key, group: field.group, label: field.label, from, to }];
  });
}

/** Old and new values in words, in the form's order. Unknown keys are left out. */
export function changeLines(before: object, after: object): ChangeLine[] {
  const [b, a] = [record(before), record(after)];
  return [...linesOf(FIELDS, b, a), ...linesOf(LIMIT_FIELDS, record(b.limits), record(a.limits))];
}

import { PLAN_FEATURES } from "@mono/commerce";
import { z } from "zod";

import { FEE_MESSAGE, feeBpsToText, feePercentField } from "@/lib/fee";
import { parseWholeNumber } from "@/lib/form-fields";
import { parseRupiah, RUPIAH_MESSAGE } from "@/lib/money";

import { COUNT_LIMITS, type CountLimit, type PlanValues, type PlanView } from "./schema";

export const YEARLY_MONTHS = 10;

const rupiah = ({ min, empty }: { min: number; empty?: boolean }) =>
  z.string().transform((value, ctx): number | null => {
    if (empty && value.trim() === "") return null;
    const parsed = parseRupiah(value);
    if (parsed === null || parsed < min) {
      ctx.addIssue({
        code: "custom",
        message: parsed === null ? RUPIAH_MESSAGE : "Harus lebih dari 0",
      });
      return z.NEVER;
    }
    return parsed;
  });

const countLimit = z
  .object({ unlimited: z.boolean(), value: z.string() })
  .transform((input, ctx): number | null => {
    if (input.unlimited) return null;
    const n = parseWholeNumber(input.value);
    if (!Number.isSafeInteger(n) || n < 1) {
      ctx.addIssue({ code: "custom", path: ["value"], message: "Isi angka 1 atau lebih" });
      return z.NEVER;
    }
    return n;
  });

export const planFormSchema = z.object({
  monthly: rupiah({ min: 1 }),
  annual: rupiah({ min: 1, empty: true }),
  setup: rupiah({ min: 0 }),
  price_from: z.boolean(),
  setup_from: z.boolean(),
  fee: feePercentField.refine((v) => v !== null, { message: FEE_MESSAGE }),
  active: z.boolean(),
  recommended: z.boolean(),
  max_products: countLimit,
  max_staff: countLimit,
  themes: countLimit,
  features: z.record(z.string(), z.boolean()),
});
export type PlanFormInput = z.input<typeof planFormSchema>;
export type PlanFormOutput = z.output<typeof planFormSchema>;

const limitOf = (value: number | null) => ({
  unlimited: value === null,
  value: value === null ? "" : String(value),
});

export function formValuesOf(plan: PlanView): PlanFormInput {
  const money = (n: number | null) => (n === null ? "" : n.toLocaleString("id-ID"));
  return {
    monthly: money(plan.monthly_price),
    annual: money(plan.annual_price),
    setup: money(plan.setup_price),
    price_from: plan.price_from,
    setup_from: plan.setup_from,
    fee: feeBpsToText(plan.mall_fee_bps),
    active: plan.active,
    recommended: plan.recommended,
    max_products: limitOf(plan.limits.max_products),
    max_staff: limitOf(plan.limits.max_staff),
    themes: limitOf(plan.limits.themes),
    features: Object.fromEntries(PLAN_FEATURES.map((f) => [f.key, plan.limits[f.key]])),
  };
}

/** What the form would change on `plan`: the PATCH body, without `expected_updated_at`. */
export function patchOf(plan: PlanView, v: PlanFormOutput): PlanValues {
  const next = {
    monthly_price: v.monthly as number,
    annual_price: v.annual,
    setup_price: v.setup as number,
    price_from: v.price_from,
    setup_from: v.setup_from,
    mall_fee_bps: v.fee as number,
    active: v.active,
    // A plan off sale has no badge.
    recommended: v.active && v.recommended,
  };
  const patch = Object.fromEntries(
    Object.entries(next).filter(([key, value]) => value !== plan[key as keyof typeof next])
  ) as PlanValues;

  const limits: NonNullable<PlanValues["limits"]> = {};
  for (const key of COUNT_LIMITS) {
    if (v[key] !== plan.limits[key]) limits[key] = v[key];
  }
  for (const { key } of PLAN_FEATURES) {
    if (v.features[key] !== plan.limits[key]) limits[key] = v.features[key] ?? false;
  }
  if (Object.keys(limits).length) patch.limits = limits;
  return patch;
}

/** The old values behind a patch, so it reads like a history entry. */
export function beforeOf(plan: PlanView, patch: PlanValues): Record<string, unknown> {
  const pick = (from: object, keys: object) =>
    Object.fromEntries(Object.keys(keys).map((k) => [k, (from as Record<string, unknown>)[k]]));
  return { ...pick(plan, patch), limits: pick(plan.limits, patch.limits ?? {}) };
}

/** Whether the patch lowers how many products or admin accounts a shop may have. */
export function lowersLimit(plan: PlanView, patch: PlanValues): boolean {
  return (["max_products", "max_staff"] satisfies CountLimit[]).some((key) => {
    const next = patch.limits?.[key];
    const old = plan.limits[key];
    return typeof next === "number" && (old === null || next < old);
  });
}

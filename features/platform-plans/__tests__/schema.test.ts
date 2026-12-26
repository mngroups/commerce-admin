import { describe, expect, it } from "vitest";

import { contractKeys } from "@/test-utils/contract";
import { CHANGES, MULAI, PLAN_VIEWS, TUMBUH } from "@/test-utils/fixtures/platform-plans";

import { changeLines } from "../changes";
import { formValuesOf, patchOf, planFormSchema } from "../form";
import { planChangeListSchema, planListSchema, planViewSchema } from "../schema";

const parse = (over: Record<string, unknown> = {}, plan = MULAI) =>
  planFormSchema.parse({ ...formValuesOf(plan), ...over });

describe("plan schemas", () => {
  it("mirror the API", () => {
    const keys = Object.keys(planViewSchema.shape).sort();
    expect(keys).toEqual(contractKeys("/v1/platform/plans/{code}", "get"));
    expect(keys).toEqual(contractKeys("/v1/platform/plans/{code}", "patch"));
    expect(keys).toEqual(contractKeys("/v1/platform/plans", "get", "items"));
    expect(Object.keys(planChangeListSchema.shape)).toEqual(
      contractKeys("/v1/platform/plans/{code}/changes", "get")
    );
    expect(planListSchema.parse({ items: PLAN_VIEWS })).toEqual({ items: PLAN_VIEWS });
    expect(planChangeListSchema.parse({ items: CHANGES })).toEqual({ items: CHANGES });
  });

  it("read an older API's plan without the new fields", () => {
    const { code, name, monthly_price, setup_price, mall_fee_bps, limits, active } = MULAI;
    const old = { code, name, monthly_price, setup_price, mall_fee_bps, limits, active };
    expect(planViewSchema.parse(old)).toMatchObject({
      annual_price: null,
      price_from: false,
      setup_from: false,
      recommended: false,
      shop_count: 0,
      updated_at: "",
    });
  });
});

describe("patchOf", () => {
  it("is empty when nothing changed, for every plan", () => {
    for (const plan of PLAN_VIEWS) expect(patchOf(plan, parse({}, plan))).toEqual({});
  });

  it("carries only the changed fields and limit keys", () => {
    const values = parse({
      monthly: "200.000",
      annual: "2.000.000",
      fee: "2,5",
      max_products: { unlimited: true, value: "100" },
      features: { ...formValuesOf(MULAI).features, vouchers: true },
    });
    expect(patchOf(MULAI, values)).toEqual({
      monthly_price: 200000,
      annual_price: 2000000,
      mall_fee_bps: 250,
      limits: { max_products: null, vouchers: true },
    });
  });

  it("clears the yearly price with null and drops the badge of a plan taken off sale", () => {
    expect(patchOf(TUMBUH, parse({ annual: "", active: false }, TUMBUH))).toEqual({
      annual_price: null,
      active: false,
      recommended: false,
    });
  });

  it("refuses bad input", () => {
    for (const over of [
      { monthly: "0" },
      { monthly: "" },
      { annual: "0" },
      { setup: "" },
      { fee: "" },
      { fee: "101" },
      { max_staff: { unlimited: false, value: "0" } },
      { themes: { unlimited: false, value: "" } },
    ]) {
      expect(planFormSchema.safeParse({ ...formValuesOf(MULAI), ...over }).success).toBe(false);
    }
  });
});

describe("changeLines", () => {
  it("reads values as words, never raw keys", () => {
    expect(changeLines(CHANGES[0].before, CHANGES[0].after)).toEqual([
      {
        key: "monthly_price",
        group: "price",
        label: "Harga bulanan",
        from: "Rp 199.000",
        to: "Rp 179.000",
      },
      {
        key: "annual_price",
        group: "price",
        label: "Harga tahunan",
        from: "Tidak diisi (di proposal)",
        to: "Rp 1.790.000",
      },
      {
        key: "max_products",
        group: "shops",
        label: "Batas produk",
        from: "Tanpa batas",
        to: "100",
      },
    ]);
  });

  it("skips unknown keys and values of the wrong type", () => {
    expect(changeLines(CHANGES[1].before, CHANGES[1].after)).toEqual([]);
    expect(changeLines({ active: "x", limits: null }, { active: "y", limits: 3 })).toEqual([]);
  });

  it("words switches, the fee and the sale status", () => {
    const lines = changeLines(
      { active: true, price_from: false, mall_fee_bps: 300, limits: { vouchers: false } },
      { active: false, price_from: true, mall_fee_bps: 250, limits: { vouchers: true } }
    );
    expect(lines.map((l) => `${l.label}: ${l.from} → ${l.to}`)).toEqual([
      "Harga langganan “mulai dari”: Tidak → Ya",
      "Status penjualan: Dijual → Tidak dijual",
      "Fee mall: 3 % → 2,5 %",
      "Voucher: Tidak → Ya",
    ]);
  });
});

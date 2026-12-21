import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { contractKeys } from "@/test-utils/contract";
import { VOUCHER } from "@/test-utils/fixtures/voucher";

import {
  defaultPeriod,
  discountText,
  periodFromIso,
  periodToIso,
  toVoucherBody,
  usageText,
  type VoucherFormInput,
  voucherFormSchema,
  voucherSchema,
  voucherStatus,
} from "../schema";

const FORM: VoucherFormInput = {
  code: "hemat10",
  kind: "percent",
  value: "10",
  max_discount: "20.000",
  min_spend: "0",
  quota: "",
  per_buyer_limit: "1",
  period: { from: "2026-12-10", to: "2026-12-31" },
  active: true,
};
const errors = (input: VoucherFormInput) =>
  Object.fromEntries(
    (voucherFormSchema.safeParse(input).error?.issues ?? []).map((i) => [
      i.path.join("."),
      i.message,
    ])
  );

describe("voucher schema mirrors the API", () => {
  it("list item and detail", () => {
    expect(Object.keys(voucherSchema.shape).sort()).toEqual(
      contractKeys("/v1/vouchers", "get", "items")
    );
    expect(Object.keys(voucherSchema.shape).sort()).toEqual(contractKeys("/v1/vouchers", "post"));
    expect(voucherSchema.parse(VOUCHER)).toEqual(VOUCHER);
  });
});

describe("display helpers", () => {
  it("describes the discount for both kinds", () => {
    expect(discountText(VOUCHER)).toBe("10% maks Rp 20.000");
    expect(discountText({ ...VOUCHER, max_discount: null })).toBe("10%");
    expect(discountText({ ...VOUCHER, kind: "fixed", value: 15000, max_discount: null })).toBe(
      "Rp 15.000"
    );
  });

  it("shows usage against the quota, ∞ when unlimited", () => {
    expect(usageText(VOUCHER)).toBe("3 / 100");
    expect(usageText({ ...VOUCHER, quota: null })).toBe("3 / ∞");
    expect(usageText({ ...VOUCHER, used_count: 1200, quota: 5000 })).toBe("1.200 / 5.000");
  });

  describe("status", () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date("2026-12-15T04:00:00Z"));
    });
    afterEach(() => vi.useRealTimers());

    it.each([
      [{}, "Aktif"],
      [{ active: false }, "Nonaktif"],
      [{ starts_at: "2026-12-20T16:00:00.000Z" }, "Belum mulai"],
      [{ ends_at: "2026-12-14T15:59:59.999Z" }, "Berakhir"],
      [{ ends_at: "2026-12-14T15:59:59.999Z", active: false }, "Berakhir"],
    ])("%j → %s", (over, label) => {
      expect(voucherStatus({ ...VOUCHER, ...over }).label).toBe(label);
    });
  });
});

describe("period in the shop's zone", () => {
  it("covers whole days in the zone and reads back", () => {
    const iso = periodToIso({ from: "2026-12-10", to: "2026-12-31" }, "Asia/Makassar");
    expect(iso).toEqual({
      starts_at: "2026-12-09T16:00:00.000Z",
      ends_at: "2026-12-31T15:59:59.999Z",
    });
    expect(periodFromIso(iso.starts_at, iso.ends_at, "Asia/Makassar")).toEqual({
      from: "2026-12-10",
      to: "2026-12-31",
    });
    expect(periodToIso({ from: "2026-12-10", to: "2026-12-10" }, "Asia/Jakarta")).toEqual({
      starts_at: "2026-12-09T17:00:00.000Z",
      ends_at: "2026-12-10T16:59:59.999Z",
    });
  });

  it("starts the default period today in the zone", () => {
    const late = Date.parse("2026-12-09T16:30:00Z"); // 23.30 WIB, 00.30 WITA
    expect(defaultPeriod("Asia/Jakarta", 30, late).from).toBe("2026-12-09");
    expect(defaultPeriod("Asia/Makassar", 30, late)).toEqual({
      from: "2026-12-10",
      to: "2027-01-09",
    });
  });
});

describe("voucherFormSchema", () => {
  it("accepts a valid percent voucher and builds the API body", () => {
    expect(errors(FORM)).toEqual({});
    expect(toVoucherBody(FORM, "Asia/Makassar")).toEqual({
      code: "HEMAT10",
      kind: "percent",
      value: 10,
      max_discount: 20000,
      min_spend: 0,
      quota: null,
      per_buyer_limit: 1,
      starts_at: "2026-12-09T16:00:00.000Z",
      ends_at: "2026-12-31T15:59:59.999Z",
      active: true,
    });
  });

  it("drops the cap for a fixed voucher and reads rupiah", () => {
    expect(
      toVoucherBody(
        {
          ...FORM,
          kind: "fixed",
          value: "Rp 15.000",
          quota: "1.000",
          per_buyer_limit: "2",
        },
        "Asia/Makassar"
      )
    ).toMatchObject({
      kind: "fixed",
      value: 15000,
      max_discount: null,
      quota: 1000,
      per_buyer_limit: 2,
    });
  });

  it.each([
    [{ code: "AB" }, "code", "Kode 3–32 karakter"],
    [{ code: "HEMAT-10" }, "code", "Kode hanya huruf dan angka"],
    [{ value: "120" }, "value", "Persen 1–100"],
    [{ value: "0" }, "value", "Persen 1–100"],
    [{ kind: "fixed", value: "0" }, "value", "Minimal Rp 1"],
    [{ kind: "fixed", value: "abc" }, "value", "Masukkan angka rupiah"],
    [{ max_discount: "x" }, "max_discount", "Masukkan angka rupiah"],
    [{ min_spend: "" }, "min_spend", "Masukkan angka rupiah"],
    [{ quota: "0" }, "quota", "Kuota minimal 1, kosongkan jika tanpa batas"],
    [{ per_buyer_limit: "0" }, "per_buyer_limit", "Batas per pembeli 1–100"],
    [{ period: null }, "period", "Pilih periode voucher"],
    [
      { period: { from: "2026-12-31", to: "2026-12-10" } },
      "period",
      "Tanggal selesai harus setelah tanggal mulai",
    ],
  ] as const)("%j → %s: %s", (over, path, message) => {
    expect(errors({ ...FORM, ...over } as VoucherFormInput)[path]).toBe(message);
  });
});

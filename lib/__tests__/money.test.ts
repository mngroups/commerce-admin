import { describe, expect, it } from "vitest";
import { z } from "zod";

import { formatRupiah, parseRupiah, rupiahField } from "../money";

describe("parseRupiah", () => {
  it.each([
    ["1.500.000", 1500000],
    ["Rp 1.500.000", 1500000],
    ["Rp1.500.000", 1500000],
    ["1500000", 1500000],
    [" 0 ", 0],
  ])("reads %j as %d", (input, expected) => {
    expect(parseRupiah(input)).toBe(expected);
  });

  it.each(["", "   ", "Rp", "-5", "12,5", "1.5a", "9007199254740993"])("rejects %j", (input) => {
    expect(parseRupiah(input)).toBeNull();
  });
});

describe("parseRupiah rejects misplaced thousands dots", () => {
  it.each(["150.00", "1.5", "1.50.000", ".500", "1500.", "Rp 12.34"])("%s → null", (input) => {
    expect(parseRupiah(input)).toBeNull();
  });
  it.each([
    ["150", 150],
    ["1.500", 1500],
    ["12.500.000", 12500000],
  ])("%s → %d", (input, out) => {
    expect(parseRupiah(input)).toBe(out);
  });
});

describe("formatRupiah", () => {
  it("formats with dot thousands", () => {
    expect(formatRupiah(1250000)).toBe("Rp 1.250.000");
    expect(formatRupiah(0)).toBe("Rp 0");
  });
  it("puts the minus sign before Rp (a discount or refund in the ledger)", () => {
    expect(formatRupiah(-24500)).toBe("−Rp 24.500");
  });
});

describe("rupiahField", () => {
  const schema = z.object({ price: rupiahField });

  it("transforms to an integer", () => {
    expect(schema.parse({ price: "Rp 75.000" })).toEqual({ price: 75000 });
  });

  it("rejects with the Indonesian message", () => {
    const result = schema.safeParse({ price: "12,5" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Masukkan angka rupiah");
  });
});

import { describe, expect, it } from "vitest";

import { AMOUNT_MESSAGE, adjustmentSchema } from "../adjustment-schema";

const issue = (input: { description: string; amount: string }) =>
  adjustmentSchema.safeParse(input).error?.issues[0]?.message;

describe("adjustmentSchema", () => {
  it("reads a signed rupiah amount", () => {
    expect(adjustmentSchema.parse({ description: " Diskon ", amount: "-50.000" })).toEqual({
      description: "Diskon",
      amount: -50000,
    });
    expect(adjustmentSchema.parse({ description: "Biaya", amount: "25000" }).amount).toBe(25000);
  });

  it("refuses zero, text and an empty description", () => {
    expect(issue({ description: "Diskon", amount: "0" })).toBe(AMOUNT_MESSAGE);
    expect(issue({ description: "Diskon", amount: "abc" })).toBe(AMOUNT_MESSAGE);
    expect(issue({ description: "  ", amount: "1000" })).toBe("Keterangan wajib diisi");
    expect(issue({ description: "x".repeat(201), amount: "1000" })).toBe("Maksimal 200 karakter");
  });
});

import { describe, expect, it } from "vitest";

import { stockAdjustSchema } from "../stock-adjust-modal";

const errors = (input: { type: "receive" | "return" | "adjust"; qty: string; note: string }) =>
  Object.fromEntries(
    (stockAdjustSchema.safeParse(input).error?.issues ?? []).map((i) => [
      i.path.join("."),
      i.message,
    ])
  );

describe("stockAdjustSchema keeps to POST /v1/stock/adjust", () => {
  it("caps the note at 255 characters", () => {
    expect(errors({ type: "adjust", qty: "-1", note: "x".repeat(255) })).toEqual({});
    expect(errors({ type: "adjust", qty: "-1", note: "x".repeat(256) }).note).toBe(
      "Maksimal 255 karakter"
    );
  });

  it("reads a quantity typed with thousands separators", () => {
    expect(errors({ type: "receive", qty: "1.500", note: "" })).toEqual({});
    expect(errors({ type: "receive", qty: "100.001", note: "" }).qty).toBe(
      "Jumlah maksimal 100.000"
    );
  });

  it("bounds the quantity to ±100.000", () => {
    expect(errors({ type: "receive", qty: "100000", note: "" })).toEqual({});
    expect(errors({ type: "receive", qty: "100001", note: "" }).qty).toBe(
      "Jumlah maksimal 100.000"
    );
    expect(errors({ type: "adjust", qty: "-100001", note: "x" }).qty).toBe(
      "Jumlah maksimal 100.000"
    );
  });
});

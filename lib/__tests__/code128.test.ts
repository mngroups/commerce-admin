import { describe, expect, it } from "vitest";

import { code128Widths, encodable, patternOf } from "../code128";

const modules = (w: number[]) => w.reduce((a, b) => a + b, 0);

describe("code128", () => {
  it("has 106 patterns of eleven modules each", () => {
    for (let v = 0; v <= 105; v++) {
      const p = patternOf(v);
      expect(p).toHaveLength(6);
      expect(modules([...p].map(Number))).toBe(11);
    }
    expect(patternOf(106)).toBe("");
  });

  it("encodes start B, the text, the check value and stop", () => {
    // "A" = 33; check = (104 + 33) % 103 = 34.
    const w = code128Widths("A") as number[];
    const expected = [patternOf(104), patternOf(33), patternOf(34), "2331112"].join("");
    expect(w.join("")).toBe(expected);
    expect(modules(w)).toBe(11 * 3 + 13);
  });

  it("weights each character by its position in the check value", () => {
    // "AB": 104 + 33*1 + 34*2 = 205 → 205 % 103 = 102.
    const w = code128Widths("AB") as number[];
    expect(w.slice(18, 24).join("")).toBe(patternOf(102));
  });

  it("refuses text set B cannot carry", () => {
    expect(encodable("WYB-1112223333")).toBe(true);
    expect(encodable("")).toBe(false);
    expect(encodable("é")).toBe(false);
    expect(code128Widths("résumé")).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { ANALYTICS, BASIC } from "@/test-utils/fixtures/analytics";
import { analyticsSchema, parseRange } from "../schema";

describe("analytics schema", () => {
  it("parses the advanced and the basic response", () => {
    expect(analyticsSchema.parse(ANALYTICS)).toEqual(ANALYTICS);
    expect(analyticsSchema.parse(BASIC).sources).toBeNull();
    expect(analyticsSchema.parse(BASIC).products).toBeNull();
  });

  it("rejects a response missing a total", () => {
    const { conversion_rate: _, ...totals } = ANALYTICS.totals;
    expect(analyticsSchema.safeParse({ ...ANALYTICS, totals }).success).toBe(false);
  });

  it("rejects sources left out instead of null", () => {
    const { sources: _, ...rest } = BASIC;
    expect(analyticsSchema.safeParse(rest).success).toBe(false);
  });
});

describe("parseRange", () => {
  it("takes only 7, 30 and 90", () => {
    expect(parseRange("7")).toBe(7);
    expect(parseRange("90")).toBe(90);
    expect(parseRange("14")).toBeNull();
    expect(parseRange(null)).toBeNull();
    expect(parseRange("abc")).toBeNull();
  });
});

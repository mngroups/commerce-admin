import { describe, expect, it } from "vitest";
import { contractKeys } from "@/test-utils/contract";
import { ANALYTICS, BASIC } from "@/test-utils/fixtures/analytics";
import { analyticsSchema, parseRange } from "../schema";

describe("analytics schema", () => {
  it("parses the advanced and the basic response", () => {
    expect(analyticsSchema.parse(ANALYTICS)).toEqual(ANALYTICS);
    expect(analyticsSchema.parse(BASIC).sources).toBeNull();
    expect(analyticsSchema.parse(BASIC).products).toBeNull();
  });

  it("matches the commerce-api contract", () => {
    expect(Object.keys(analyticsSchema.shape).sort()).toEqual(contractKeys("/v1/analytics", "get"));
  });

  it("requires ai_crawls, locked or not", () => {
    expect(analyticsSchema.parse(BASIC).ai_crawls.locked).toBe(true);
    const { ai_crawls: _, ...rest } = BASIC;
    expect(analyticsSchema.safeParse(rest).success).toBe(false);
  });

  it("takes tracking_since as a date or null", () => {
    expect(analyticsSchema.parse({ ...BASIC, tracking_since: null }).tracking_since).toBeNull();
    const { tracking_since: _, ...rest } = BASIC;
    expect(analyticsSchema.safeParse(rest).success).toBe(false);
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

import { describe, expect, it } from "vitest";

import { formatCount, formatDate, formatDateTime, formatPriceRange } from "../format";

describe("format", () => {
  it("formats a price range", () => {
    expect(formatPriceRange(50000, 75000)).toBe("Rp 50.000 – Rp 75.000");
    expect(formatPriceRange(50000, 50000)).toBe("Rp 50.000");
  });

  it("formats counts with thousands separators", () => {
    expect(formatCount(1500)).toBe("1.500");
    expect(formatCount(1_250_000)).toBe("1.250.000");
    expect(formatCount(0)).toBe("0");
    expect(formatCount(-1200)).toBe("-1.200");
  });

  it("formats API timestamps in WITA", () => {
    // 2026-12-10T02:00Z is 10.00 WITA (UTC+8).
    expect(formatDateTime("2026-12-10T02:00:00Z")).toBe("10 Des 2026, 10.00");
    expect(formatDate("2026-12-09T17:00:00Z")).toBe("10 Des 2026");
  });
});

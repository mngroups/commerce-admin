import { describe, expect, it } from "vitest";

import { formatDate, formatDateTime, formatPriceRange } from "../format";

describe("format", () => {
  it("formats a price range", () => {
    expect(formatPriceRange(50000, 75000)).toBe("Rp 50.000 – Rp 75.000");
    expect(formatPriceRange(50000, 50000)).toBe("Rp 50.000");
  });

  it("formats API timestamps in WITA", () => {
    // 2026-12-10T02:00Z is 10.00 WITA (UTC+8).
    expect(formatDateTime("2026-12-10T02:00:00Z")).toBe("10 Des 2026, 10.00");
    expect(formatDate("2026-12-09T17:00:00Z")).toBe("10 Des 2026");
  });
});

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

  it("formats API timestamps in the shop's zone, with its label", () => {
    // 2026-12-10T02:00Z is 09.00 WIB, 10.00 WITA, 11.00 WIT.
    expect(formatDateTime("2026-12-10T02:00:00Z", "Asia/Makassar")).toBe("10 Des 2026, 10.00 WITA");
    expect(formatDateTime("2026-12-10T02:00:00Z", "Asia/Jakarta")).toBe("10 Des 2026, 09.00 WIB");
    expect(formatDateTime("2026-12-10T02:00:00Z", "Asia/Jayapura")).toBe("10 Des 2026, 11.00 WIT");
    // 16.30Z on 9 Dec is still 9 Dec in WIB, already 10 Dec in WITA.
    expect(formatDate("2026-12-09T16:30:00Z", "Asia/Jakarta")).toBe("9 Des 2026");
    expect(formatDate("2026-12-09T16:30:00Z", "Asia/Makassar")).toBe("10 Des 2026");
  });
});

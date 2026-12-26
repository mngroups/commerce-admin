import { describe, expect, it } from "vitest";

import { feePercentField, formatFeeBps, SUBSCRIPTION_STATUS_LABELS } from "../fee";

describe("formatFeeBps", () => {
  it("shows bps as a percent with a decimal comma", () => {
    expect(formatFeeBps(150)).toBe("1,5 %");
    expect(formatFeeBps(300)).toBe("3 %");
    expect(formatFeeBps(0)).toBe("0 %");
    expect(formatFeeBps(125)).toBe("1,25 %");
  });
});

describe("feePercentField", () => {
  it("reads a percent into bps; empty is null", () => {
    expect(feePercentField.parse("1.5")).toBe(150);
    expect(feePercentField.parse("1,5")).toBe(150);
    expect(feePercentField.parse(" 2 ")).toBe(200);
    expect(feePercentField.parse("")).toBeNull();
    expect(feePercentField.parse("100")).toBe(10000);
  });

  it("refuses out of range or too precise", () => {
    for (const bad of ["101", "-1", "1.234", "abc"]) {
      const r = feePercentField.safeParse(bad);
      expect(r.success).toBe(false);
      expect(r.error?.issues[0]?.message).toBe("Fee 0–100 %, maksimal 2 desimal");
    }
  });
});

describe("SUBSCRIPTION_STATUS_LABELS", () => {
  it("labels every status", () => {
    expect(SUBSCRIPTION_STATUS_LABELS).toEqual({
      setup: { label: "Penyiapan", tone: "info" },
      trial: { label: "Uji coba", tone: "info" },
      active: { label: "Aktif", tone: "success" },
      past_due: { label: "Menunggak", tone: "warning" },
      cancelled: { label: "Dibatalkan", tone: "default" },
    });
  });
});

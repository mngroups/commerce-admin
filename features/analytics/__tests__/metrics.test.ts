import { describe, expect, it } from "vitest";
import { ANALYTICS } from "@/test-utils/fixtures/analytics";
import {
  delta,
  deviceLabel,
  formatRate,
  formatShare,
  funnelSteps,
  isEmpty,
  operatorLabel,
  pageKindLabel,
  partialTrackingSince,
  rateDelta,
  share,
  sourceLabel,
} from "../helpers/metrics";
import type { Analytics } from "../schema";

describe("delta", () => {
  it("is up or down against the previous period", () => {
    expect(delta({ value: 235, previous: 200 })).toEqual({ direction: "up", text: "+17,5%" });
    expect(delta({ value: 50, previous: 100 })).toEqual({ direction: "down", text: "−50%" });
    expect(delta({ value: 7, previous: 7 })).toEqual({ direction: "flat", text: "0%" });
  });

  it("is neutral when there is nothing to compare with", () => {
    expect(delta({ value: 10, previous: 0 })).toEqual({ direction: "neutral", text: null });
    expect(delta({ value: 0, previous: 0 })).toEqual({ direction: "neutral", text: null });
  });
});

describe("rateDelta", () => {
  it("counts percentage points", () => {
    expect(rateDelta({ value: 0.032, previous: 0.02 })).toEqual({
      direction: "up",
      text: "+1,2 poin",
    });
    expect(rateDelta({ value: 0.01, previous: 0.02 })).toEqual({
      direction: "down",
      text: "−1 poin",
    });
    expect(rateDelta({ value: 0.02, previous: 0.02 })).toEqual({
      direction: "flat",
      text: "0 poin",
    });
    expect(rateDelta({ value: 0.02, previous: 0 })).toEqual({ direction: "neutral", text: null });
  });
});

describe("shares", () => {
  it("formats rates and shares, with a dash for divide by zero", () => {
    expect(formatRate(0.0234)).toBe("2,3%");
    expect(share(1, 4)).toBe(25);
    expect(share(3, 0)).toBeNull();
    expect(formatShare(null)).toBe("—");
    expect(formatShare(42.5)).toBe("42,5%");
  });
});

describe("funnelSteps", () => {
  it("gives each step its share of the start and of the step before", () => {
    const steps = funnelSteps({
      sessions: 200,
      product_views: 100,
      add_to_cart: 40,
      checkout: 20,
      paid: 10,
    });
    expect(steps.map((s) => s.label)).toEqual([
      "Kunjungan",
      "Lihat produk",
      "Keranjang",
      "Checkout",
      "Dibayar",
    ]);
    expect(steps[0]).toMatchObject({ count: 200, ofStart: 100, ofPrevious: null });
    expect(steps[1]).toMatchObject({ ofStart: 50, ofPrevious: 50 });
    expect(steps[4]).toMatchObject({ count: 10, ofStart: 5, ofPrevious: 50 });
  });

  it("never shows more than 100%", () => {
    // Paid orders can outnumber checkout sessions (orders paid from before tracking began).
    const steps = funnelSteps({
      sessions: 10,
      product_views: 4,
      add_to_cart: 2,
      checkout: 1,
      paid: 30,
    });
    expect(steps[4]).toMatchObject({ count: 30, ofStart: 100, ofPrevious: 100 });
    expect(share(5, 2)).toBe(100);
  });

  it("never divides by zero", () => {
    const steps = funnelSteps({
      sessions: 0,
      product_views: 0,
      add_to_cart: 0,
      checkout: 0,
      paid: 0,
    });
    expect(steps.every((s) => s.ofStart === null && s.ofPrevious === null)).toBe(true);
    const gap = funnelSteps({
      sessions: 5,
      product_views: 0,
      add_to_cart: 0,
      checkout: 0,
      paid: 0,
    });
    expect(gap[2]).toMatchObject({ ofStart: 0, ofPrevious: null });
  });
});

describe("isEmpty", () => {
  it("is true only when every total is 0", () => {
    expect(isEmpty(ANALYTICS)).toBe(false);
    const zero = (): Analytics["totals"]["visitors"] => ({ value: 0, previous: 3 });
    const totals = {
      visitors: zero(),
      sessions: zero(),
      page_views: zero(),
      orders: zero(),
      revenue: zero(),
      conversion_rate: zero(),
    };
    expect(isEmpty({ ...ANALYTICS, totals })).toBe(true);
    expect(
      isEmpty({ ...ANALYTICS, totals: { ...totals, orders: { value: 1, previous: 0 } } })
    ).toBe(false);
  });
});

describe("labels", () => {
  it("names known sources and devices and keeps unknown ones", () => {
    expect(sourceLabel("direct")).toBe("Langsung");
    expect(sourceLabel("whatsapp")).toBe("WhatsApp");
    expect(sourceLabel("ai")).toBe("AI (ChatGPT, Perplexity, dll.)");
    expect(sourceLabel("line")).toBe("line");
    expect(deviceLabel("mobile")).toBe("Ponsel");
    expect(deviceLabel("watch")).toBe("watch");
  });
});

describe("partialTrackingSince", () => {
  it("is the tracking date only when it falls after the range's first day", () => {
    expect(partialTrackingSince(ANALYTICS)).toBeNull();
    expect(partialTrackingSince({ ...ANALYTICS, tracking_since: null })).toBeNull();
    expect(partialTrackingSince({ ...ANALYTICS, tracking_since: "2026-12-15" })).toBeNull();
    expect(partialTrackingSince({ ...ANALYTICS, tracking_since: "2026-12-18" })).toBe("2026-12-18");
    expect(
      partialTrackingSince({ ...ANALYTICS, daily: [], tracking_since: "2026-12-18" })
    ).toBeNull();
  });
});

describe("AI crawl labels", () => {
  it("names operators and page kinds, and falls back", () => {
    expect(operatorLabel("openai")).toBe("OpenAI (ChatGPT)");
    expect(operatorLabel("newbot")).toBe("newbot");
    expect(pageKindLabel("home")).toBe("Beranda");
    expect(pageKindLabel("product")).toBe("Produk");
    expect(pageKindLabel("category")).toBe("Kategori");
    expect(pageKindLabel("info")).toBe("Info toko");
    expect(pageKindLabel("weird")).toBe("Lainnya");
  });
});

import { describe, expect, it } from "vitest";

import { OPEN_PLAN, planFeatures, SHOP_PLAN } from "@/test-utils/fixtures/plan";

import {
  aiLock,
  analyticsLock,
  catalogFeedLock,
  domainLock,
  exportLock,
  featureLock,
  LOCK_FALLBACK,
  lockText,
  productLock,
  seoLock,
  serverEventsLock,
  staffLock,
  staffText,
  voucherLock,
} from "../lock";

const at = (products: number, max: number | null = 100) => ({
  ...SHOP_PLAN,
  usage: { products },
  limits: { ...SHOP_PLAN.limits!, max_products: max },
});

describe("productLock", () => {
  it("locks at the limit and names the unlocking plan", () => {
    expect(productLock(at(100))).toBe(
      "Batas 100 produk paket Omza Mulai sudah tercapai. Tersedia di paket Omza Tumbuh."
    );
    expect(productLock(at(120))).not.toBeNull();
  });

  it("is open below the limit, unlimited, while loading, single shop or without limits", () => {
    expect(productLock(at(99))).toBeNull();
    expect(productLock(at(5000, null))).toBeNull();
    expect(productLock(undefined)).toBeNull();
    expect(productLock({ ...at(100), single_shop: true })).toBeNull();
    expect(productLock({ ...at(100), limits: null, limits_plan_name: null })).toBeNull();
  });

  it("asks to contact the team when no plan unlocks more", () => {
    expect(
      productLock({ ...at(100), unlocks: { ...SHOP_PLAN.unlocks, more_products: null } })
    ).toBe("Batas 100 produk paket Omza Mulai sudah tercapai. Hubungi tim Omza untuk naik paket.");
  });
});

describe("domainLock", () => {
  it("locks a plan without a custom domain", () => {
    expect(domainLock(SHOP_PLAN)).toBe(
      "Domain sendiri tidak termasuk paket Omza Mulai. Tersedia di paket Omza Tumbuh."
    );
    expect(domainLock({ ...SHOP_PLAN, features: planFeatures([], null) })).toBe(
      "Domain sendiri tidak termasuk paket Omza Mulai. Hubungi tim Omza untuk naik paket."
    );
  });

  it("is open when the plan allows it, while loading or single shop", () => {
    expect(domainLock({ ...SHOP_PLAN, features: planFeatures(["custom_domain"]) })).toBeNull();
    expect(domainLock(undefined)).toBeNull();
    expect(domainLock({ ...SHOP_PLAN, single_shop: true })).toBeNull();
  });
});

describe("voucherLock and exportLock", () => {
  it("lock a plan without the feature and name the plan that has it", () => {
    expect(voucherLock(SHOP_PLAN)).toBe(
      "Voucher tidak termasuk paket Omza Mulai. Tersedia di paket Omza Tumbuh."
    );
    expect(exportLock(SHOP_PLAN)).toBe(
      "Ekspor pelanggan tidak termasuk paket Omza Mulai. Tersedia di paket Omza Tumbuh."
    );
    expect(voucherLock({ ...SHOP_PLAN, features: planFeatures([], null) })).toBe(
      "Voucher tidak termasuk paket Omza Mulai. Hubungi tim Omza untuk naik paket."
    );
  });

  it.each([voucherLock, exportLock])("are open when nothing limits: %o", (lock) => {
    expect(lock(OPEN_PLAN)).toBeNull();
    expect(lock(undefined)).toBeNull();
    expect(lock({ ...SHOP_PLAN, single_shop: true })).toBeNull();
    expect(lock({ ...SHOP_PLAN, limits: null, limits_plan_name: null })).toBeNull();
  });
});

describe("a shop without a plan", () => {
  it("is locked by the limits that apply to it", () => {
    const none = { ...SHOP_PLAN, plan: null, status: null, usage: { products: 100 } };
    for (const lock of [productLock, domainLock, voucherLock, exportLock]) {
      expect(lock(none)).toContain("Omza Mulai");
    }
  });
});

describe("staffText", () => {
  it.each([
    [{ max: 5, used: 3 }, "3 / 5"],
    [{ max: 5, used: null }, "Maks. 5"],
    [{ max: null, used: 3 }, "3 / Tanpa batas"],
    [{ max: null, used: null }, "Tanpa batas"],
  ])("writes %o as %s", (usage, text) => {
    expect(staffText(usage)).toBe(text);
  });
});

describe("staffLock", () => {
  it("locks at the limit and names the unlocking plan", () => {
    expect(staffLock(SHOP_PLAN, { max: 1, used: 1 })).toBe(
      "Batas 1 staf paket Omza Mulai sudah tercapai. Tersedia di paket Omza Tumbuh."
    );
    expect(staffLock(OPEN_PLAN, { max: 5, used: 7 })).toContain("Omza Multi-channel");
  });

  it("is open below the limit, unlimited, single shop or while anything is unknown", () => {
    expect(staffLock(OPEN_PLAN, { max: 5, used: 4 })).toBeNull();
    expect(staffLock(SHOP_PLAN, { max: null, used: 9 })).toBeNull();
    expect(staffLock(SHOP_PLAN, { max: 1, used: null })).toBeNull();
    expect(staffLock(SHOP_PLAN, undefined)).toBeNull();
    expect(staffLock(undefined, { max: 1, used: 1 })).toBeNull();
    expect(staffLock({ ...SHOP_PLAN, single_shop: true }, { max: 1, used: 1 })).toBeNull();
  });
});

describe("seoLock", () => {
  it("locks without seo_overrides and opens with it, while loading or single shop", () => {
    expect(seoLock(SHOP_PLAN)).toBe(
      "SEO per produk tidak termasuk paket Omza Mulai. Tersedia di paket Omza Tumbuh."
    );
    expect(seoLock(OPEN_PLAN)).toBeNull();
    expect(seoLock(undefined)).toBeNull();
    expect(seoLock({ ...SHOP_PLAN, single_shop: true })).toBeNull();
  });
});

describe("aiLock", () => {
  it("locks Mulai and opens Tumbuh, while loading or single shop", () => {
    expect(aiLock(SHOP_PLAN)).toBe(
      "Info toko, FAQ & Dibaca AI tidak termasuk paket Omza Mulai. Tersedia di paket Omza Tumbuh."
    );
    expect(aiLock(OPEN_PLAN)).toBeNull();
    expect(aiLock(undefined)).toBeNull();
    expect(aiLock({ ...SHOP_PLAN, single_shop: true })).toBeNull();
  });
});

describe("featureLock", () => {
  it("names the feature, the current plan and the unlocking plan", () => {
    expect(analyticsLock(SHOP_PLAN)).toBe(
      "Analisis lanjutan tidak termasuk paket Omza Mulai. Tersedia di paket Omza Tumbuh."
    );
    expect(serverEventsLock(SHOP_PLAN)).toContain("Conversions API (Meta & TikTok) tidak termasuk");
    expect(catalogFeedLock(SHOP_PLAN)).toContain("Feed katalog (Google & Meta) tidak termasuk");
  });

  it("asks to contact the team when no plan has it", () => {
    expect(featureLock("catalog_feed", { ...SHOP_PLAN, features: planFeatures([], null) })).toBe(
      "Feed katalog (Google & Meta) tidak termasuk paket Omza Mulai. Hubungi tim Omza untuk naik paket."
    );
  });

  it("is open when held, while loading, single shop, or without limits or features", () => {
    expect(featureLock("catalog_feed", OPEN_PLAN)).toBeNull();
    expect(featureLock("catalog_feed", undefined)).toBeNull();
    expect(featureLock("catalog_feed", { ...SHOP_PLAN, single_shop: true })).toBeNull();
    expect(
      featureLock("catalog_feed", { ...SHOP_PLAN, limits: null, limits_plan_name: null })
    ).toBeNull();
    expect(featureLock("catalog_feed", { ...SHOP_PLAN, features: [] })).toBeNull();
  });

  it("lockText falls back to a neutral line", () => {
    expect(lockText("vouchers", SHOP_PLAN)).toContain("Voucher tidak termasuk");
    expect(lockText("vouchers", undefined)).toBe(LOCK_FALLBACK);
    expect(LOCK_FALLBACK).toBe("Tidak termasuk paket Anda.");
  });
});

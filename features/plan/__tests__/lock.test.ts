import { describe, expect, it } from "vitest";

import { SHOP_PLAN } from "@/test-utils/fixtures/plan";

import { domainLock, productLock } from "../lock";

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

  it("is open below the limit, unlimited, while loading, single shop or without a plan", () => {
    expect(productLock(at(99))).toBeNull();
    expect(productLock(at(5000, null))).toBeNull();
    expect(productLock(undefined)).toBeNull();
    expect(productLock({ ...at(100), single_shop: true })).toBeNull();
    expect(productLock({ ...at(100), limits: null, plan: null })).toBeNull();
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
    expect(
      domainLock({ ...SHOP_PLAN, unlocks: { ...SHOP_PLAN.unlocks, custom_domain: null } })
    ).toBe("Domain sendiri tidak termasuk paket Omza Mulai. Hubungi tim Omza untuk naik paket.");
  });

  it("is open when the plan allows it, while loading or single shop", () => {
    expect(
      domainLock({ ...SHOP_PLAN, limits: { ...SHOP_PLAN.limits!, custom_domain: true } })
    ).toBeNull();
    expect(domainLock(undefined)).toBeNull();
    expect(domainLock({ ...SHOP_PLAN, single_shop: true })).toBeNull();
  });
});

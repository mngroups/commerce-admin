import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { OPEN_PLAN, SHOP_PLAN } from "@/test-utils/fixtures/plan";
import { renderShop } from "@/test-utils/render-shop";

const getShopPlanAction = vi.fn();
const getStaffUsageAction = vi.fn();
vi.mock("../../actions/plan.actions", () => ({ getShopPlanAction, getStaffUsageAction }));

const { PlanPage } = await import("../plan-page");

/** The value (with any hint) beside a label in "Batas paket". */
async function row(label: string) {
  const term = await within(await section("Batas paket")).findByText(label);
  return term.nextElementSibling?.textContent;
}

const section = (name: string) => screen.findByRole("region", { name });

describe("PlanPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getShopPlanAction.mockResolvedValue(SHOP_PLAN);
    getStaffUsageAction.mockResolvedValue({ max: 1, used: 1 });
  });

  it("shows the plan, its status, price, mall fee and limits used", async () => {
    renderShop(<PlanPage />);
    const plan = await section("Paket kamu");
    expect(within(plan).getByText("Omza Mulai")).toBeInTheDocument();
    expect(within(plan).getByText("Uji coba")).toBeInTheDocument();
    expect(within(plan).getByText("15 Jan 2027")).toBeInTheDocument();
    expect(within(plan).getByText("Rp 199.000 / bulan")).toBeInTheDocument();
    expect(within(plan).getByText("3 %")).toBeInTheDocument();
  });

  it("lists every limit and the plan that lifts the ones in the way", async () => {
    renderShop(<PlanPage />);
    const limits = await section("Batas paket");
    expect(await within(limits).findByText("1 / 1")).toBeInTheDocument();
    expect(
      within(limits)
        .getAllByRole("term")
        .map((t) => t.textContent)
    ).toEqual([
      "Produk",
      "Staf",
      "Tema",
      "Domain sendiri",
      "Voucher",
      "Ekspor pelanggan",
      "Logo sendiri di panel",
    ]);
    expect(await row("Produk")).toBe("42 / 100");
    expect(await row("Staf")).toBe("1 / 1Tersedia di paket Omza Tumbuh");
    expect(await row("Tema")).toBe("1 tema");
    for (const label of ["Domain sendiri", "Voucher", "Ekspor pelanggan"]) {
      expect(await row(label)).toBe("TidakTersedia di paket Omza Tumbuh");
    }
    expect(await row("Logo sendiri di panel")).toBe("TidakTersedia di paket Omza Multi-channel");
  });

  it("has nothing to unlock where the plan has it all", async () => {
    getShopPlanAction.mockResolvedValue({
      ...OPEN_PLAN,
      limits: { ...OPEN_PLAN.limits, custom_logo: true },
      unlocks: { ...OPEN_PLAN.unlocks, custom_logo: null },
    });
    getStaffUsageAction.mockResolvedValue({ max: 5, used: 2 });
    renderShop(<PlanPage />);
    expect(await row("Voucher")).toBe("Ya");
    expect(await row("Ekspor pelanggan")).toBe("Ya");
    expect(await row("Logo sendiri di panel")).toBe("Ya");
    expect(await row("Tema")).toBe("Semua tema");
    expect(screen.queryByText(/Tersedia di paket/)).not.toBeInTheDocument();
  });

  it("still shows the page and the staff maximum when the usage does not load", async () => {
    getStaffUsageAction.mockRejectedValue(new Error("x"));
    renderShop(<PlanPage />);
    expect(await row("Staf")).toBe("Maks. 1");
  });

  it("shows an unlimited product count and an allowed domain", async () => {
    getShopPlanAction.mockResolvedValue({
      ...SHOP_PLAN,
      limits: { ...SHOP_PLAN.limits, max_products: null, custom_domain: true },
      unlocks: { ...SHOP_PLAN.unlocks, more_products: null, custom_domain: null },
    });
    renderShop(<PlanPage />);
    expect(await row("Produk")).toBe("42 / Tanpa batas");
    expect(await row("Domain sendiri")).toBe("Ya");
  });

  it("explains a shop without a plan", async () => {
    getShopPlanAction.mockResolvedValue({
      ...SHOP_PLAN,
      plan: null,
      status: null,
      current_period_end: null,
      mall_fee_bps: null,
    });
    renderShop(<PlanPage />);
    expect(
      await screen.findByText("Toko belum punya paket. Batas paket Omza Mulai berlaku.")
    ).toBeInTheDocument();
    expect(await row("Produk")).toBe("42 / 100");
  });

  it("shows an error with retry", async () => {
    getShopPlanAction.mockRejectedValue(new Error("x"));
    renderShop(<PlanPage />);
    expect(await screen.findByText("Gagal memuat paket")).toBeInTheDocument();
  });
});

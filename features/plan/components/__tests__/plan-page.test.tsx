import { PLAN_FEATURES } from "@mono/commerce";
import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OPEN_PLAN, planFeatures, SHOP_PLAN } from "@/test-utils/fixtures/plan";
import { renderShop } from "@/test-utils/render-shop";

import { shopPlanSchema } from "../../schema";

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

  it("shows a shop being prepared without a period end", async () => {
    getShopPlanAction.mockResolvedValue({ ...SHOP_PLAN, status: "setup" });
    renderShop(<PlanPage />);
    const plan = await section("Paket kamu");
    expect(within(plan).getByText("Penyiapan")).toBeInTheDocument();
    expect(within(plan).queryByText("Periode berakhir")).not.toBeInTheDocument();
    expect(within(plan).queryByText("15 Jan 2027")).not.toBeInTheDocument();
    expect(
      screen.getByText("Toko sedang disiapkan. Gratis 1 bulan dimulai saat toko dibuka.")
    ).toBeInTheDocument();
  });

  it("shows an active subscription without a period end", async () => {
    getShopPlanAction.mockResolvedValue({
      ...SHOP_PLAN,
      status: "active",
      current_period_end: null,
    });
    renderShop(<PlanPage />);
    const plan = await section("Paket kamu");
    expect(within(plan).getByText("Omza Mulai")).toBeInTheDocument();
    expect(within(plan).queryByText("Periode berakhir")).not.toBeInTheDocument();
  });

  it("renders a shop without a subscription as the API will send it", async () => {
    getShopPlanAction.mockResolvedValue(
      shopPlanSchema.parse({
        ...SHOP_PLAN,
        plan: null,
        status: null,
        current_period_end: null,
        billing_cycle: null,
        agreed_annual_price: null,
        prepaid_until: null,
        ends_at: null,
      })
    );
    renderShop(<PlanPage />);
    const plan = await section("Paket kamu");
    expect(within(plan).getByText(/Toko belum punya paket/)).toBeInTheDocument();
    expect(await section("Batas paket")).toBeInTheDocument();
  });

  it("says nothing about preparing for a shop that is open", async () => {
    renderShop(<PlanPage />);
    await section("Paket kamu");
    expect(screen.queryByText(/Toko sedang disiapkan/)).not.toBeInTheDocument();
  });

  it("lists the count limits and every catalog feature with the plan that unlocks it", async () => {
    renderShop(<PlanPage />);
    const limits = await section("Batas paket");
    expect(await within(limits).findByText("1 / 1")).toBeInTheDocument();
    expect(
      within(limits)
        .getAllByRole("term")
        .map((t) => t.querySelector("span:first-child")?.textContent ?? t.textContent)
    ).toEqual(["Produk", "Staf", "Tema", ...PLAN_FEATURES.map((f) => f.label)]);
    expect(await row("Produk")).toBe("42 / 100");
    expect(await row("Staf")).toBe("1 / 1Tersedia di paket Omza Tumbuh");
    expect(await row("Tema")).toBe("1 tema");
    for (const f of PLAN_FEATURES) {
      const item = within(limits).getByTestId(`plan-feature-${f.key}`);
      expect(within(item).getByText(f.label)).toBeInTheDocument();
      expect(within(item).getByText(f.description)).toBeInTheDocument();
      expect(item).toHaveTextContent("TidakTersedia di paket Omza Tumbuh");
    }
  });

  it("asks to contact the team when no plan has a feature", async () => {
    getShopPlanAction.mockResolvedValue({ ...SHOP_PLAN, features: planFeatures([], null) });
    renderShop(<PlanPage />);
    const item = await screen.findByTestId("plan-feature-vouchers");
    expect(item).toHaveTextContent("TidakHubungi tim Omza untuk naik paket.");
    expect(item).not.toHaveTextContent("Tersedia di paket");
  });

  it("has no hint where the plan has every feature", async () => {
    getShopPlanAction.mockResolvedValue({
      ...OPEN_PLAN,
      features: planFeatures(PLAN_FEATURES.map((f) => f.key)),
    });
    getStaffUsageAction.mockResolvedValue({ max: 5, used: 2 });
    renderShop(<PlanPage />);
    expect(await screen.findByTestId("plan-feature-vouchers")).toHaveTextContent("Ya");
    for (const f of PLAN_FEATURES) {
      expect(screen.getByTestId(`plan-feature-${f.key}`)).toHaveTextContent(/Ya$/);
    }
    expect(await row("Tema")).toBe("Semua tema");
    expect(screen.queryByText(/Tersedia di paket/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Hubungi tim Omza untuk naik paket\.$/)).not.toBeInTheDocument();
  });

  it("still shows the page and the staff maximum when the usage does not load", async () => {
    getStaffUsageAction.mockRejectedValue(new Error("x"));
    renderShop(<PlanPage />);
    expect(await row("Staf")).toBe("Maks. 1");
  });

  it("shows an unlimited product count", async () => {
    getShopPlanAction.mockResolvedValue({
      ...SHOP_PLAN,
      limits: { ...SHOP_PLAN.limits, max_products: null },
      unlocks: { ...SHOP_PLAN.unlocks, more_products: null },
    });
    renderShop(<PlanPage />);
    expect(await row("Produk")).toBe("42 / Tanpa batas");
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

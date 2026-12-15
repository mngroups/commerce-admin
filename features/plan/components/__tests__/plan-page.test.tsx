import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SHOP_PLAN } from "@/test-utils/fixtures/plan";
import { renderShop } from "@/test-utils/render-shop";

const getShopPlanAction = vi.fn();
vi.mock("../../actions/plan.actions", () => ({ getShopPlanAction }));

const { PlanPage } = await import("../plan-page");

const section = (name: string) => screen.findByRole("region", { name });

describe("PlanPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getShopPlanAction.mockResolvedValue(SHOP_PLAN);
  });

  it("shows the plan, its status, price, mall fee and limits used", async () => {
    renderShop(<PlanPage />);
    const plan = await section("Paket kamu");
    expect(within(plan).getByText("Omza Mulai")).toBeInTheDocument();
    expect(within(plan).getByText("Uji coba")).toBeInTheDocument();
    expect(within(plan).getByText("15 Jan 2027")).toBeInTheDocument();
    expect(within(plan).getByText("Rp 199.000 / bulan")).toBeInTheDocument();
    expect(within(plan).getByText("3 %")).toBeInTheDocument();
    const limits = await section("Batas paket");
    expect(within(limits).getByText("42 / 100")).toBeInTheDocument();
    expect(within(limits).getByText("Tidak")).toBeInTheDocument();
  });

  it("shows an unlimited product count and an allowed domain", async () => {
    getShopPlanAction.mockResolvedValue({
      ...SHOP_PLAN,
      limits: { ...SHOP_PLAN.limits, max_products: null, custom_domain: true },
    });
    renderShop(<PlanPage />);
    const limits = await section("Batas paket");
    expect(within(limits).getByText("42 / Tanpa batas")).toBeInTheDocument();
    expect(within(limits).getByText("Ya")).toBeInTheDocument();
  });

  it("explains a shop without a plan", async () => {
    getShopPlanAction.mockResolvedValue({
      ...SHOP_PLAN,
      plan: null,
      status: null,
      current_period_end: null,
      mall_fee_bps: null,
      limits: null,
    });
    renderShop(<PlanPage />);
    expect(
      await screen.findByText("Toko belum punya paket. Hubungi tim Omza.")
    ).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Batas paket" })).not.toBeInTheDocument();
  });

  it("shows an error with retry", async () => {
    getShopPlanAction.mockRejectedValue(new Error("x"));
    renderShop(<PlanPage />);
    expect(await screen.findByText("Gagal memuat paket")).toBeInTheDocument();
  });
});

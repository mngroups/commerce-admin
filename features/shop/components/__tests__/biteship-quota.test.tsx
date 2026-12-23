import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BITESHIP_PLANS, biteshipQuotaSchema } from "@/features/shop/schema";
import { SETTINGS, SHIPPING_ACCOUNT, SHIPPING_SETTINGS } from "@/test-utils/fixtures/shop";
import { ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

const actions = {
  getShippingAccountAction: vi.fn(),
  updateBiteshipPlanAction: vi.fn(),
  checkQuotaAction: vi.fn(),
  updateCodAction: vi.fn(),
  connectShippingAction: vi.fn(),
  updateShippingAction: vi.fn(),
  disconnectShippingAction: vi.fn(),
  tryCourierAction: vi.fn(),
  checkShippingAction: vi.fn(),
};
vi.mock("../../actions/shipping-account.actions", () => actions);
const getShopSettingsAction = vi.fn();
vi.mock("../../actions/shop.actions", () => ({ getShopSettingsAction }));
vi.mock("@/features/regions/actions/regions.actions", () => ({ searchRegionsAction: vi.fn() }));

const { ShippingSection } = await import("../shipping-section");

const QUOTA = { plan: "starter", limit: 100, used: 80, warn: true, problem: null } as const;
const PROBLEM = {
  message: "Kuota pesanan bulanan Biteship sudah habis. Naikkan paket Biteship.",
  since: "2026-12-22T03:00:00.000Z",
};
const settingsWith = (quota: object | null) => ({
  ...SHIPPING_SETTINGS,
  account: { ...SHIPPING_ACCOUNT, quota },
});
const answer = (settings: object) =>
  actions.getShippingAccountAction.mockResolvedValue({ available: true, settings });
const user = userEvent.setup();

async function card() {
  const region = await screen.findByRole("region", { name: "Pengiriman" });
  await waitFor(() =>
    expect(within(region).queryByTestId("shipping-skeleton")).not.toBeInTheDocument()
  );
  return within(region);
}

describe("Biteship quota", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getShopSettingsAction.mockResolvedValue(SETTINGS);
  });

  it("mirrors the contract's quota", async () => {
    const doc = (await import("@/contract/openapi.json")).default as unknown as {
      paths: Record<string, { get: { responses: Record<string, unknown> } }>;
    };
    const text = JSON.stringify(doc.paths["/v1/shop/shipping-account"]);
    for (const plan of BITESHIP_PLANS) expect(text).toContain(`"${plan}"`);
    const quota = biteshipQuotaSchema.shape;
    for (const key of Object.keys(quota)) expect(text).toContain(`"${key}"`);
    expect(Object.keys(quota).sort()).toEqual(["limit", "plan", "problem", "used", "warn"]);
  });

  it("shows usage, warns at 80% and shows the plan", async () => {
    answer(settingsWith(QUOTA));
    renderShop(<ShippingSection />);
    const region = await card();
    expect(region.getByText("80 dari 100 pesanan bulan ini")).toBeVisible();
    expect(region.getByText("Kuota hampir habis")).toBeVisible();
    expect(region.getByRole("combobox", { name: /paket/i })).toBeVisible();
  });

  it("stays calm below 80% and for Enterprise has no limit", async () => {
    answer(settingsWith({ ...QUOTA, used: 10, warn: false }));
    const { unmount } = renderShop(<ShippingSection />);
    let region = await card();
    expect(region.getByText("10 dari 100 pesanan bulan ini")).toBeVisible();
    expect(region.queryByText("Kuota hampir habis")).not.toBeInTheDocument();
    unmount();
    answer(settingsWith({ ...QUOTA, plan: "enterprise", limit: null, warn: false }));
    renderShop(<ShippingSection />);
    region = await card();
    expect(await region.findByText("80 pesanan bulan ini")).toBeVisible();
  });

  it("saves the plan the seller picks", async () => {
    answer(settingsWith(QUOTA));
    actions.updateBiteshipPlanAction.mockResolvedValue(
      ok(settingsWith({ ...QUOTA, plan: "grow" }))
    );
    renderShop(<ShippingSection />);
    const region = await card();
    await user.click(region.getByRole("combobox", { name: /paket/i }));
    await user.click(await screen.findByRole("option", { name: /Grow/ }));
    await waitFor(() => expect(region.getByRole("button", { name: "Simpan paket" })).toBeEnabled());
    await user.click(region.getByRole("button", { name: "Simpan paket" }));
    await waitFor(() =>
      expect(actions.updateBiteshipPlanAction).toHaveBeenCalledWith({ biteship_plan: "grow" })
    );
  });

  it("shows the quota problem and clears it with Periksa lagi", async () => {
    answer(settingsWith({ ...QUOTA, used: 100, problem: PROBLEM }));
    actions.checkQuotaAction.mockResolvedValue(ok(settingsWith({ ...QUOTA, used: 100 })));
    renderShop(<ShippingSection />);
    const region = await card();
    expect(region.getByText("Kuota pesanan Biteship habis")).toBeVisible();
    expect(region.getByText(PROBLEM.message)).toBeVisible();
    expect(region.getByText(/Naikkan paket di dasbor Biteship/)).toBeVisible();
    await user.click(region.getByRole("button", { name: "Periksa lagi" }));
    await waitFor(() => expect(actions.checkQuotaAction).toHaveBeenCalled());
    await waitFor(() =>
      expect(region.queryByText("Kuota pesanan Biteship habis")).not.toBeInTheDocument()
    );
  });

  it("says the problem is still there when Biteship still refuses", async () => {
    const still = settingsWith({ ...QUOTA, problem: PROBLEM });
    answer(still);
    actions.checkQuotaAction.mockResolvedValue(ok(still));
    renderShop(<ShippingSection />);
    const region = await card();
    await user.click(region.getByRole("button", { name: "Periksa lagi" }));
    expect(await screen.findByText(/masih ditandai habis/)).toBeVisible();
  });

  it("says Biteship is required for a trial shop without one", async () => {
    getShopSettingsAction.mockResolvedValue({ ...SETTINGS, in_trial: true });
    answer(SHIPPING_SETTINGS);
    renderShop(<ShippingSection />);
    const region = await card();
    expect(await region.findByText("Wajib untuk toko di masa awal")).toBeVisible();
    expect(region.getByText(/Starter cukup untuk sampai 100 pesanan/)).toBeVisible();
  });

  it("does not say it once Biteship is connected, or for a graduated shop", async () => {
    getShopSettingsAction.mockResolvedValue({ ...SETTINGS, in_trial: true });
    answer(settingsWith(QUOTA));
    const { unmount } = renderShop(<ShippingSection />);
    let region = await card();
    expect(region.queryByText("Wajib untuk toko di masa awal")).not.toBeInTheDocument();
    unmount();
    getShopSettingsAction.mockResolvedValue({ ...SETTINGS, in_trial: false });
    answer(SHIPPING_SETTINGS);
    renderShop(<ShippingSection />);
    region = await card();
    expect(region.queryByText("Wajib untuk toko di masa awal")).not.toBeInTheDocument();
  });
});

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MARKETING } from "@/test-utils/fixtures/shop";
import { fail, ok } from "@/test-utils/query";
import { OWNER, renderShop } from "@/test-utils/render-shop";

const actions = { getShopMarketingAction: vi.fn(), updateShopMarketingAction: vi.fn() };
vi.mock("../../actions/shop.actions", () => actions);

const { MarketingSection } = await import("../marketing-section");

const card = async () => screen.findByRole("region", { name: "Pemasaran" });
const save = (r: HTMLElement) => userEvent.click(within(r).getByRole("button", { name: "Simpan" }));

describe("MarketingSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.getShopMarketingAction.mockResolvedValue(MARKETING);
    actions.updateShopMarketingAction.mockImplementation(async (patch) =>
      ok({ ...MARKETING, ...patch })
    );
  });

  it("shows the saved values, hints and the cookie note", async () => {
    renderShop(<MarketingSection />);
    const r = await card();
    expect(within(r).getByLabelText("ID Google Analytics 4")).toHaveValue("G-ABC123XYZ");
    expect(within(r).getByLabelText("ID Meta Pixel")).toHaveValue("");
    expect(within(r).getByText("Contoh: G-ABC123XYZ")).toBeInTheDocument();
    expect(
      within(r).getByText(/Pixel aktif setelah pembeli menyetujui cookie/)
    ).toBeInTheDocument();
    expect(within(r).getByRole("button", { name: "Simpan" })).toBeDisabled();
  });

  it("is hidden without shop.settings:manage", () => {
    renderShop(<MarketingSection />, { permissions: [] });
    expect(screen.queryByRole("region", { name: "Pemasaran" })).not.toBeInTheDocument();
    expect(OWNER.length).toBeGreaterThan(0);
  });

  it("shows an error when loading fails", async () => {
    actions.getShopMarketingAction.mockRejectedValue(new Error("x"));
    renderShop(<MarketingSection />);
    expect(await screen.findByText("Gagal memuat pengaturan pemasaran")).toBeInTheDocument();
  });

  it("validates each field", async () => {
    renderShop(<MarketingSection />);
    const r = await card();
    const ga4 = within(r).getByLabelText("ID Google Analytics 4");
    await userEvent.clear(ga4);
    await userEvent.type(ga4, "x");
    expect(await within(r).findByText(/ID GA4 diawali G-/)).toBeInTheDocument();
    await userEvent.type(within(r).getByLabelText("ID Meta Pixel"), "12");
    expect(await within(r).findByText("ID Meta Pixel 10–20 angka")).toBeInTheDocument();
    await userEvent.type(within(r).getByLabelText("ID TikTok Pixel"), "abc");
    expect(await within(r).findByText(/ID TikTok Pixel 15–25/)).toBeInTheDocument();
    await userEvent.type(within(r).getByLabelText("Verifikasi Google Search Console"), "abc");
    expect(await within(r).findByText(/Kode verifikasi 10–100/)).toBeInTheDocument();
    expect(within(r).getByRole("button", { name: "Simpan" })).toBeDisabled();
  });

  it("extracts the content of a pasted meta tag and saves only changed fields", async () => {
    renderShop(<MarketingSection />);
    const r = await card();
    const field = within(r).getByLabelText("Verifikasi Google Search Console");
    await userEvent.click(field);
    await userEvent.paste('<meta name="google-site-verification" content="abcdefghij123" />');
    await save(r);
    await waitFor(() =>
      expect(actions.updateShopMarketingAction).toHaveBeenCalledWith({
        google_site_verification: "abcdefghij123",
      })
    );
    expect(await screen.findByText("Pengaturan disimpan")).toBeInTheDocument();
  });

  it("clears an id as null", async () => {
    renderShop(<MarketingSection />);
    const r = await card();
    await userEvent.clear(within(r).getByLabelText("ID Google Analytics 4"));
    await save(r);
    await waitFor(() =>
      expect(actions.updateShopMarketingAction).toHaveBeenCalledWith({ ga4_id: null })
    );
  });

  it("shows the API error", async () => {
    actions.updateShopMarketingAction.mockResolvedValue(fail("ID Meta Pixel tidak valid"));
    renderShop(<MarketingSection />);
    const r = await card();
    await userEvent.type(within(r).getByLabelText("ID Meta Pixel"), "1234567890");
    await save(r);
    expect(await screen.findByText("ID Meta Pixel tidak valid")).toBeInTheDocument();
  });
});

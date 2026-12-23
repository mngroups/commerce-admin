import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SHOP_PLAN } from "@/test-utils/fixtures/plan";
import { MARKETING, MARKETING_TUMBUH, SETTINGS } from "@/test-utils/fixtures/shop";
import { fail, ok } from "@/test-utils/query";
import { OWNER, renderShop } from "@/test-utils/render-shop";

const actions = {
  getShopMarketingAction: vi.fn(),
  updateShopMarketingAction: vi.fn(),
  getShopSettingsAction: vi.fn(async () => SETTINGS),
};
vi.mock("../../actions/shop.actions", () => actions);
const getShopPlanAction = vi.fn();
vi.mock("@/features/plan/actions/plan.actions", () => ({
  getShopPlanAction,
  getStaffUsageAction: vi.fn(),
}));

const { MarketingSection } = await import("../marketing-section");

const card = async () => screen.findByRole("region", { name: "Pemasaran" });
const capi = async () => screen.findByRole("region", { name: "Conversions API" });
const feed = async () => screen.findByRole("region", { name: "Feed katalog" });
const save = (r: HTMLElement) => userEvent.click(within(r).getByRole("button", { name: "Simpan" }));

describe("MarketingSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getShopPlanAction.mockResolvedValue(SHOP_PLAN);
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

  it("shows the Bing field with its hint, validates it and saves the pasted tag", async () => {
    renderShop(<MarketingSection />);
    const r = await card();
    const bing = within(r).getByLabelText("Kode verifikasi Bing");
    expect(
      within(r).getByText(/Dari Bing Webmaster Tools \(metode tag meta HTML\)/)
    ).toBeInTheDocument();
    await userEvent.type(bing, "abc");
    expect(await within(r).findByText("Kode verifikasi Bing tidak valid")).toBeInTheDocument();
    await userEvent.clear(bing);
    await userEvent.click(bing);
    await userEvent.paste(
      '<meta name="msvalidate.01" content="0123456789ABCDEF0123456789abcdef" />'
    );
    await save(r);
    await waitFor(() =>
      expect(actions.updateShopMarketingAction).toHaveBeenCalledWith({
        bing_site_verification: "0123456789ABCDEF0123456789abcdef",
      })
    );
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

  describe("Conversions API", () => {
    const tumbuh = (patch: object = {}) =>
      actions.getShopMarketingAction.mockResolvedValue({ ...MARKETING_TUMBUH, ...patch });

    it("is locked with the plan upsell without server_events", async () => {
      renderShop(<MarketingSection />);
      const r = await capi();
      expect(
        await within(r).findByText(
          "Conversions API (Meta & TikTok) tidak termasuk paket Omza Mulai. Tersedia di paket Omza Tumbuh."
        )
      ).toBeInTheDocument();
      expect(within(r).getByRole("link", { name: "Lihat paket" })).toHaveAttribute(
        "href",
        "/pengaturan/paket"
      );
      expect(within(r).queryByLabelText("Token Meta Conversions API")).not.toBeInTheDocument();
    });

    it("sets a new token as a password and saves only it", async () => {
      tumbuh({ meta_capi_token_set: false, server_events: { meta: null, tiktok: null } });
      renderShop(<MarketingSection />);
      const r = await capi();
      const input = within(r).getByLabelText("Token Meta Conversions API");
      expect(input).toHaveAttribute("type", "password");
      expect(
        within(r).getByText(/Meta Events Manager → Settings → Conversions API/)
      ).toBeInTheDocument();
      expect(within(r).getByText(/TikTok Events Manager → pilih pixel/)).toBeInTheDocument();
      await userEvent.type(input, "EAAB-token");
      await save(r);
      await waitFor(() =>
        expect(actions.updateShopMarketingAction).toHaveBeenCalledWith({
          meta_capi_token: "EAAB-token",
        })
      );
      expect(await screen.findByText("Conversions API disimpan")).toBeInTheDocument();
    });

    it("shows a stored token as Tersimpan with its last delivery or error", async () => {
      tumbuh();
      renderShop(<MarketingSection />);
      const r = await capi();
      expect(within(r).getAllByText("Tersimpan")).toHaveLength(2);
      expect(within(r).queryByLabelText("Token Meta Conversions API")).not.toBeInTheDocument();
      expect(
        within(r).getByText(
          (_, el) => el?.textContent === "Terakhir terkirim 20 Des 2026, 09.00 WIB"
        )
      ).toBeInTheDocument();
      expect(within(r).getByRole("alert")).toHaveTextContent("Gagal terkirim: Token tidak valid");
    });

    it("says nothing was sent yet for a stored token without deliveries", async () => {
      tumbuh({ server_events: { meta: null, tiktok: null } });
      renderShop(<MarketingSection />);
      const r = await capi();
      expect(within(r).getAllByText("Belum ada event terkirim")).toHaveLength(2);
    });

    it("replaces a stored token, or cancels back to Tersimpan", async () => {
      tumbuh();
      renderShop(<MarketingSection />);
      const r = await capi();
      await userEvent.click(within(r).getByRole("button", { name: "Ganti token TikTok" }));
      await userEvent.click(within(r).getByRole("button", { name: "Batal" }));
      expect(within(r).queryByLabelText("Token TikTok Events API")).not.toBeInTheDocument();
      await userEvent.click(within(r).getByRole("button", { name: "Ganti token TikTok" }));
      await userEvent.type(within(r).getByLabelText("Token TikTok Events API"), "tt-new");
      await save(r);
      await waitFor(() =>
        expect(actions.updateShopMarketingAction).toHaveBeenCalledWith({
          tiktok_events_token: "tt-new",
        })
      );
      await waitFor(() =>
        expect(within(r).queryByLabelText("Token TikTok Events API")).not.toBeInTheDocument()
      );
    });

    it("clears a token with null", async () => {
      tumbuh();
      actions.updateShopMarketingAction.mockResolvedValue(
        ok({ ...MARKETING_TUMBUH, meta_capi_token_set: false })
      );
      renderShop(<MarketingSection />);
      const r = await capi();
      await userEvent.click(within(r).getByRole("button", { name: "Hapus token Meta" }));
      await waitFor(() =>
        expect(actions.updateShopMarketingAction).toHaveBeenCalledWith({ meta_capi_token: null })
      );
      expect(await screen.findByText("Token Meta dihapus")).toBeInTheDocument();
      expect(await within(r).findByLabelText("Token Meta Conversions API")).toBeInTheDocument();
    });

    it("keeps the Meta test event code behind Lanjutan until one is set", async () => {
      tumbuh({ meta_test_event_code: null });
      renderShop(<MarketingSection />);
      const r = await capi();
      expect(within(r).queryByLabelText("Kode uji Meta (opsional)")).not.toBeInTheDocument();
      await userEvent.click(within(r).getByRole("button", { name: /Lanjutan/ }));
      await userEvent.type(within(r).getByLabelText("Kode uji Meta (opsional)"), "TEST9");
      await save(r);
      await waitFor(() =>
        expect(actions.updateShopMarketingAction).toHaveBeenCalledWith({
          meta_test_event_code: "TEST9",
        })
      );
    });

    it("saves and clears the Meta test event code", async () => {
      tumbuh();
      renderShop(<MarketingSection />);
      const r = await capi();
      const code = within(r).getByLabelText("Kode uji Meta (opsional)");
      expect(code).toHaveValue("TEST123");
      await userEvent.clear(code);
      await save(r);
      await waitFor(() =>
        expect(actions.updateShopMarketingAction).toHaveBeenCalledWith({
          meta_test_event_code: null,
        })
      );
    });
  });

  describe("Feed katalog", () => {
    it("is locked with the plan upsell without catalog_feed", async () => {
      renderShop(<MarketingSection />);
      const r = await feed();
      expect(
        await within(r).findByText(
          "Feed katalog (Google & Meta) tidak termasuk paket Omza Mulai. Tersedia di paket Omza Tumbuh."
        )
      ).toBeInTheDocument();
      expect(within(r).queryByRole("button", { name: /Salin URL/ })).not.toBeInTheDocument();
    });

    it("shows a neutral lock line while the plan is unknown", async () => {
      getShopPlanAction.mockReturnValue(new Promise(() => {}));
      renderShop(<MarketingSection />);
      const r = await feed();
      expect(within(r).getByText("Tidak termasuk paket Anda.")).toBeInTheDocument();
    });

    it("says a sandbox shop has no feed", async () => {
      actions.getShopMarketingAction.mockResolvedValue({ ...MARKETING_TUMBUH, feed_urls: null });
      renderShop(<MarketingSection />);
      const r = await feed();
      expect(within(r).getByText("Toko mode uji tidak punya feed.")).toBeInTheDocument();
    });

    it("shows both feed URLs with how-tos and copies them", async () => {
      const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error());
      Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
      actions.getShopMarketingAction.mockResolvedValue(MARKETING_TUMBUH);
      renderShop(<MarketingSection />);
      const r = await feed();
      expect(within(r).getByText("https://toko.omza.id/feeds/google.xml")).toBeInTheDocument();
      expect(within(r).getByText(/Products → Feeds → Scheduled fetch/)).toBeInTheDocument();
      expect(within(r).getByText(/Catalog → Data sources → Data feed/)).toBeInTheDocument();
      await userEvent.click(within(r).getByRole("button", { name: "Salin URL feed Google" }));
      expect(writeText).toHaveBeenCalledWith("https://toko.omza.id/feeds/google.xml");
      expect(await screen.findByText("URL disalin")).toBeInTheDocument();
      await userEvent.click(within(r).getByRole("button", { name: "Salin URL feed Meta" }));
      expect(writeText).toHaveBeenLastCalledWith("https://toko.omza.id/feeds/meta.xml");
      expect(await screen.findByText("Gagal menyalin URL")).toBeInTheDocument();
    });
  });
});

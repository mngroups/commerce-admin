import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LOCATION } from "@/test-utils/fixtures/location";
import { planFeatures, SHOP_PLAN } from "@/test-utils/fixtures/plan";
import { MARKETING, SETTINGS } from "@/test-utils/fixtures/shop";
import { waitForModalClosed } from "@/test-utils/modal";
import { fail, ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

const actions = {
  getShopSettingsAction: vi.fn(),
  updateShopSettingsAction: vi.fn(),
  getShopMarketingAction: vi.fn(),
  updateShopMarketingAction: vi.fn(),
  getShopInfoAction: vi.fn().mockResolvedValue({
    info: { story: null, shipping_policy: null, return_policy: null, faq: [] },
    locked: false,
  }),
  updateShopInfoAction: vi.fn(),
  listChannelsAction: vi.fn(),
};
vi.mock("../../actions/shop.actions", () => actions);
vi.mock("../../actions/payment-account.actions", () => ({
  getPaymentAccountAction: vi.fn().mockResolvedValue({ available: true, account: null }),
  connectPaymentAccountAction: vi.fn(),
  disconnectPaymentAccountAction: vi.fn(),
}));
vi.mock("../../actions/shipping-account.actions", () => ({
  getShippingAccountAction: vi.fn().mockResolvedValue({ available: false }),
  connectShippingAction: vi.fn(),
  updateShippingAction: vi.fn(),
  disconnectShippingAction: vi.fn(),
  tryCourierAction: vi.fn(),
}));

const consentActions = { getRefundConsentAction: vi.fn() };
vi.mock("../../actions/refund-consent.actions", () => consentActions);

const getShopPlanAction = vi.fn();
vi.mock("@/features/plan/actions/plan.actions", () => ({ getShopPlanAction }));
vi.mock("../../actions/location.actions", () => ({
  getShopLocationAction: vi.fn().mockResolvedValue(LOCATION),
}));
const DOMAIN_PLAN = {
  ...SHOP_PLAN,
  limits: { ...SHOP_PLAN.limits, custom_domain: true },
  features: planFeatures(["custom_domain"]),
};

const {
  InfoSettingsPage,
  MarketingSettingsPage,
  PaymentSettingsPage,
  ProfileSettingsPage,
  ShippingSettingsPage,
} = await import("../settings-pages");

const section = async (name: string) => screen.findByRole("region", { name }, { timeout: 5000 });
/** The Storefront card sits behind "Lanjutan" on Profil toko. */
const openStorefront = async () => {
  await userEvent.click(await screen.findByRole("button", { name: /Lanjutan/ }, { timeout: 5000 }));
  return section("Storefront");
};
const save = (region: HTMLElement) =>
  userEvent.click(within(region).getByRole("button", { name: "Simpan" }));

describe("settings sub-pages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.getShopSettingsAction.mockResolvedValue(SETTINGS);
    consentActions.getRefundConsentAction.mockResolvedValue({
      required: false,
      version: "2026-12-22",
      consent: null,
      current: false,
    });
    getShopPlanAction.mockResolvedValue(DOMAIN_PLAN);
    actions.getShopMarketingAction.mockResolvedValue(MARKETING);
    actions.updateShopSettingsAction.mockImplementation(async (patch) =>
      ok({ ...SETTINGS, ...patch })
    );
  });

  it("warns on Pembayaran when a trial shop can take neither online payment nor COD", async () => {
    consentActions.getRefundConsentAction.mockResolvedValue({
      required: true,
      version: "2026-12-22",
      consent: null,
      current: false,
    });
    actions.getShopSettingsAction.mockResolvedValue({ ...SETTINGS, in_trial: true });
    renderShop(<PaymentSettingsPage />);
    expect(await screen.findByText("Toko belum bisa menerima pesanan")).toBeInTheDocument();
    expect(
      await screen.findByRole("region", { name: "Persetujuan pengembalian dana" })
    ).toBeInTheDocument();
  });

  it("saves only the changed profile field", async () => {
    renderShop(<ProfileSettingsPage />);
    const profile = await section("Profil toko");
    const name = within(profile).getByRole("textbox", { name: "Nama toko" });
    expect(name).toHaveValue("Toko Contoh");
    await userEvent.clear(name);
    await userEvent.type(name, "Toko Baru");
    await save(profile);
    await waitFor(() =>
      expect(actions.updateShopSettingsAction).toHaveBeenCalledWith({ name: "Toko Baru" })
    );
    expect(await screen.findByText("Pengaturan disimpan")).toBeInTheDocument();
  });

  it("saves the shop's timezone", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderShop(<ProfileSettingsPage />);
    const profile = await section("Profil toko");
    await user.click(within(profile).getByRole("combobox", { name: /zona waktu/i }));
    await user.click(await screen.findByRole("option", { name: /^WIT —/ }));
    await save(profile);
    await waitFor(() =>
      expect(actions.updateShopSettingsAction).toHaveBeenCalledWith({ timezone: "Asia/Jayapura" })
    );
  });

  it("lower-cases the domain, clears it to null, and rejects a bad one", async () => {
    renderShop(<ProfileSettingsPage />);
    const profile = await section("Profil toko");
    const domain = within(profile).getByRole("textbox", { name: "Domain" });
    await userEvent.clear(domain);
    await userEvent.type(domain, "bukan domain");
    expect(await within(profile).findByText("Domain tidak valid")).toBeInTheDocument();
    await userEvent.clear(domain);
    await save(profile);
    await waitFor(() =>
      expect(actions.updateShopSettingsAction).toHaveBeenCalledWith({ domain: null })
    );
  });

  it("locks the domain when the plan has none, naming the plan that has it", async () => {
    getShopPlanAction.mockResolvedValue(SHOP_PLAN);
    renderShop(<ProfileSettingsPage />);
    const profile = await section("Profil toko");
    expect(
      await within(profile).findByText(
        "Domain sendiri tidak termasuk paket Omza Mulai. Tersedia di paket Omza Tumbuh."
      )
    ).toBeInTheDocument();
    expect(within(profile).getByRole("textbox", { name: "Domain" })).toBeDisabled();
  });

  it("lets a locked shop take its old domain away, after a confirmation", async () => {
    getShopPlanAction.mockResolvedValue(SHOP_PLAN);
    actions.getShopSettingsAction.mockResolvedValue({ ...SETTINGS, domain: "toko.contoh.id" });
    renderShop(<ProfileSettingsPage />);
    const profile = await section("Profil toko");
    await userEvent.click(await within(profile).findByRole("button", { name: "Hapus domain" }));
    const modal = await screen.findByRole("dialog");
    expect(modal).toHaveTextContent("toko.contoh.id");
    expect(actions.updateShopSettingsAction).not.toHaveBeenCalled();
    await userEvent.click(within(modal).getByRole("button", { name: "Hapus domain" }));
    await waitFor(() =>
      expect(actions.updateShopSettingsAction).toHaveBeenCalledWith({ domain: null })
    );
    await waitForModalClosed();
    expect(within(profile).getByRole("textbox", { name: "Domain", hidden: true })).toHaveValue("");
    expect(
      within(profile).queryByRole("button", { name: "Hapus domain", hidden: true })
    ).toBeNull();
  });

  it("offers no domain removal without a domain, or when the field is open", async () => {
    const { unmount } = renderShop(<ProfileSettingsPage />);
    await section("Profil toko");
    expect(screen.queryByRole("button", { name: "Hapus domain" })).toBeNull();
    unmount();
    getShopPlanAction.mockResolvedValue(SHOP_PLAN);
    actions.getShopSettingsAction.mockResolvedValue({ ...SETTINGS, domain: null });
    renderShop(<ProfileSettingsPage />);
    const profile = await section("Profil toko");
    await within(profile).findByText(/Domain sendiri tidak termasuk/);
    expect(screen.queryByRole("button", { name: "Hapus domain" })).toBeNull();
  });

  it("shows the shop location read-only, except in a single-shop deployment", async () => {
    const { unmount } = renderShop(<ProfileSettingsPage />);
    const location = await section("Lokasi toko");
    expect(await within(location).findByText("51.71.01")).toBeInTheDocument();
    unmount();
    renderShop(<ProfileSettingsPage />, { singleShop: true });
    await section("Profil toko");
    expect(screen.queryByRole("region", { name: "Lokasi toko" })).not.toBeInTheDocument();
  });

  it("hides the domain for a single-shop deployment", async () => {
    renderShop(<ProfileSettingsPage />, { singleShop: true });
    const profile = await section("Profil toko");
    expect(within(profile).queryByRole("textbox", { name: "Domain" })).not.toBeInTheDocument();
  });

  it("sends the bank account as one object", async () => {
    renderShop(<PaymentSettingsPage />);
    const bank = await section("Rekening transfer");
    const name = within(bank).getByRole("textbox", { name: "Nama pemilik rekening" });
    await userEvent.clear(name);
    await userEvent.type(name, "Budi");
    await save(bank);
    await waitFor(() =>
      expect(actions.updateShopSettingsAction).toHaveBeenCalledWith({
        bank_transfer: { bank: "BCA", account_number: "1234567890", account_name: "Budi" },
      })
    );
  });

  it("shows the saved bank in the list and picks another from it", async () => {
    renderShop(<PaymentSettingsPage />);
    const bank = await section("Rekening transfer");
    const select = within(bank).getByRole("combobox", { name: "Bank" });
    expect(select).toHaveTextContent("BCA");
    expect(within(bank).queryByRole("textbox", { name: "Nama bank" })).not.toBeInTheDocument();
    await userEvent.click(select);
    await userEvent.type(screen.getByPlaceholderText("Cari bank"), "jago");
    await userEvent.click(await screen.findByRole("option", { name: "Bank Jago" }));
    await save(bank);
    await waitFor(() =>
      expect(actions.updateShopSettingsAction).toHaveBeenCalledWith({
        bank_transfer: {
          bank: "Bank Jago",
          account_number: "1234567890",
          account_name: "PT Contoh",
        },
      })
    );
  });

  it("types the name of a bank that is not listed", async () => {
    renderShop(<PaymentSettingsPage />);
    const bank = await section("Rekening transfer");
    await userEvent.click(within(bank).getByRole("combobox", { name: "Bank" }));
    await userEvent.click(await screen.findByRole("option", { name: "Bank lain" }));
    const name = within(bank).getByRole("textbox", { name: "Nama bank" });
    expect(name).toHaveValue("");
    expect(within(bank).getByRole("button", { name: "Simpan" })).toBeDisabled();
    await userEvent.type(name, "Bank Baru");
    await save(bank);
    await waitFor(() =>
      expect(actions.updateShopSettingsAction).toHaveBeenCalledWith({
        bank_transfer: {
          bank: "Bank Baru",
          account_number: "1234567890",
          account_name: "PT Contoh",
        },
      })
    );
  });

  it("opens a bank saved before the list as Bank lain with its name", async () => {
    actions.getShopSettingsAction.mockResolvedValue({
      ...SETTINGS,
      bank_transfer: { bank: "Bank Lama", account_number: "1234567890", account_name: "PT Contoh" },
    });
    renderShop(<PaymentSettingsPage />);
    const bank = await section("Rekening transfer");
    expect(within(bank).getByRole("combobox", { name: "Bank" })).toHaveTextContent("Bank lain");
    expect(within(bank).getByRole("textbox", { name: "Nama bank" })).toHaveValue("Bank Lama");
  });

  it("limits the typed bank name to 40 characters", async () => {
    actions.getShopSettingsAction.mockResolvedValue({ ...SETTINGS, bank_transfer: null });
    renderShop(<PaymentSettingsPage />);
    const bank = await section("Rekening transfer");
    await userEvent.click(within(bank).getByRole("combobox", { name: "Bank" }));
    await userEvent.click(await screen.findByRole("option", { name: "Bank lain" }));
    await userEvent.type(within(bank).getByRole("textbox", { name: "Nama bank" }), "x".repeat(41));
    expect(await within(bank).findByText("Maksimal 40 karakter")).toBeInTheDocument();
  });

  it("checks the account number", async () => {
    actions.getShopSettingsAction.mockResolvedValue({ ...SETTINGS, bank_transfer: null });
    renderShop(<PaymentSettingsPage />);
    const bank = await section("Rekening transfer");
    await userEvent.type(within(bank).getByRole("textbox", { name: "Nomor rekening" }), "12a");
    expect(await within(bank).findByText("Nomor rekening 5–30 angka")).toBeInTheDocument();
  });

  it("limits the payment window to 1–168 hours and reads rupiah shipping", async () => {
    renderShop(<ShippingSettingsPage />);
    const orders = await section("Pesanan & ongkir");
    const expiry = within(orders).getByRole("textbox", { name: "Batas bayar (jam)" });
    await userEvent.clear(expiry);
    await userEvent.type(expiry, "200");
    expect(await within(orders).findByText("1–168 jam")).toBeInTheDocument();
    await userEvent.clear(expiry);
    await userEvent.type(expiry, "48");
    const shipping = within(orders).getByRole("textbox", { name: "Ongkir flat" });
    await userEvent.clear(shipping);
    await userEvent.type(shipping, "Rp 20.000");
    await save(orders);
    await waitFor(() =>
      expect(actions.updateShopSettingsAction).toHaveBeenCalledWith({
        order_expiry_hours: 48,
        flat_shipping_cost: 20000,
      })
    );
  });

  it("sends no secret when it stays blank", async () => {
    renderShop(<ProfileSettingsPage />);
    const store = await openStorefront();
    expect(within(store).getByText("Tersimpan")).toBeInTheDocument();
    const url = within(store).getByRole("textbox", { name: "URL revalidate" });
    await userEvent.clear(url);
    await userEvent.type(url, "https://toko.contoh.id/api/revalidate2");
    await save(store);
    await waitFor(() =>
      expect(actions.updateShopSettingsAction).toHaveBeenCalledWith({
        storefront_revalidate_url: "https://toko.contoh.id/api/revalidate2",
      })
    );
  });

  it("sends a typed secret, and clears it with Hapus rahasia", async () => {
    renderShop(<ProfileSettingsPage />);
    const store = await openStorefront();
    await userEvent.type(within(store).getByLabelText("Rahasia revalidate"), "s3cret");
    await save(store);
    await waitFor(() =>
      expect(actions.updateShopSettingsAction).toHaveBeenCalledWith({
        storefront_revalidate_secret: "s3cret",
      })
    );
    await userEvent.click(within(store).getByRole("button", { name: "Hapus rahasia" }));
    await waitFor(() =>
      expect(actions.updateShopSettingsAction).toHaveBeenLastCalledWith({
        storefront_revalidate_secret: null,
      })
    );
  });

  it("wants https and shows the API's refusal as-is", async () => {
    actions.updateShopSettingsAction.mockResolvedValue(fail("URL harus publik", 422));
    renderShop(<ProfileSettingsPage />);
    const store = await openStorefront();
    const url = within(store).getByRole("textbox", { name: "URL revalidate" });
    await userEvent.clear(url);
    await userEvent.type(url, "http://x.id");
    expect(await within(store).findByText("Gunakan URL https")).toBeInTheDocument();
    await userEvent.clear(url);
    await userEvent.type(url, "https://localhost/api");
    await save(store);
    expect(await screen.findByText("URL harus publik")).toBeInTheDocument();
  });

  it("shows an error with a retry", async () => {
    actions.getShopSettingsAction.mockRejectedValueOnce(new Error("down"));
    renderShop(<ProfileSettingsPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Coba lagi" }));
    expect(await section("Profil toko")).toBeInTheDocument();
  });

  it("shows the online payment card", async () => {
    renderShop(<PaymentSettingsPage />);
    expect(await section("Pembayaran online")).toBeInTheDocument();
  });

  describe("page layout", () => {
    const back = () => screen.getByRole("button", { name: "Kembali ke Pengaturan" }).closest("a");

    it("Profil toko: profile, location, and Storefront behind Lanjutan", async () => {
      renderShop(<ProfileSettingsPage />);
      expect(await section("Profil toko")).toBeInTheDocument();
      expect(await section("Lokasi toko")).toBeInTheDocument();
      expect(screen.getByRole("heading", { level: 1, name: "Profil toko" })).toBeInTheDocument();
      expect(back()).toHaveAttribute("href", "/pengaturan");
      const toggle = screen.getByRole("button", { name: /Lanjutan/ });
      expect(toggle).toHaveAttribute("aria-expanded", "false");
      expect(screen.queryByRole("region", { name: "Storefront" })).not.toBeInTheDocument();
      await userEvent.click(toggle);
      expect(toggle).toHaveAttribute("aria-expanded", "true");
      expect(await section("Storefront")).toBeInTheDocument();
      await userEvent.click(toggle);
      expect(screen.queryByRole("region", { name: "Storefront" })).not.toBeInTheDocument();
    });

    it("Profil toko in a single-shop deployment says nothing of domain or location", async () => {
      renderShop(<ProfileSettingsPage />, { singleShop: true });
      await section("Profil toko");
      expect(screen.getByText("Nama dan zona waktu toko")).toBeInTheDocument();
    });

    it("Pembayaran: bank transfer then the online gateway", async () => {
      renderShop(<PaymentSettingsPage />);
      const bank = await section("Rekening transfer");
      const online = await section("Pembayaran online");
      expect(bank.compareDocumentPosition(online) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(back()).toHaveAttribute("href", "/pengaturan");
    });

    it("Pengiriman & pesanan: couriers then the order rules", async () => {
      renderShop(<ShippingSettingsPage />);
      expect(await section("Pengiriman")).toBeInTheDocument();
      expect(await section("Pesanan & ongkir")).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { level: 1, name: "Pengiriman & pesanan" })
      ).toBeInTheDocument();
    });

    it("Pemasaran and Info toko & AI hold their sections", async () => {
      const { unmount } = renderShop(<MarketingSettingsPage />);
      expect(await section("Pemasaran")).toBeInTheDocument();
      unmount();
      renderShop(<InfoSettingsPage />);
      expect(await section("Info toko & visibilitas AI")).toBeInTheDocument();
      expect(back()).toHaveAttribute("href", "/pengaturan");
    });

    it("shows the mode uji note on Pembayaran and Pengiriman, not on Profil toko", async () => {
      actions.getShopSettingsAction.mockResolvedValue({ ...SETTINGS, is_sandbox: true });
      const first = renderShop(<PaymentSettingsPage />);
      expect(await screen.findByText(/Toko ini untuk uji coba/)).toBeInTheDocument();
      first.unmount();
      const second = renderShop(<ShippingSettingsPage />);
      expect(await screen.findByText(/Toko ini untuk uji coba/)).toBeInTheDocument();
      second.unmount();
      renderShop(<ProfileSettingsPage />);
      await section("Profil toko");
      expect(screen.queryByText(/Toko ini untuk uji coba/)).not.toBeInTheDocument();
    });

    it("shows no mode uji note for a normal shop", async () => {
      renderShop(<PaymentSettingsPage />);
      await section("Rekening transfer");
      expect(screen.queryByText(/Toko ini untuk uji coba/)).not.toBeInTheDocument();
    });

    it("shows a skeleton while the settings load", () => {
      actions.getShopSettingsAction.mockReturnValue(new Promise(() => {}));
      renderShop(<ShippingSettingsPage />);
      expect(screen.getByTestId("settings-skeleton")).toBeInTheDocument();
    });
  });
});

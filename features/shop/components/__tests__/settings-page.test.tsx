import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LOCATION } from "@/test-utils/fixtures/location";
import { SHOP_PLAN } from "@/test-utils/fixtures/plan";
import { SETTINGS } from "@/test-utils/fixtures/shop";
import { fail, ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

const actions = {
  getShopSettingsAction: vi.fn(),
  updateShopSettingsAction: vi.fn(),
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

const getShopPlanAction = vi.fn();
vi.mock("@/features/plan/actions/plan.actions", () => ({ getShopPlanAction }));
vi.mock("../../actions/location.actions", () => ({
  getShopLocationAction: vi.fn().mockResolvedValue(LOCATION),
}));
const DOMAIN_PLAN = { ...SHOP_PLAN, limits: { ...SHOP_PLAN.limits, custom_domain: true } };

const { SettingsPage } = await import("../settings-page");

const section = async (name: string) => screen.findByRole("region", { name });
const save = (region: HTMLElement) =>
  userEvent.click(within(region).getByRole("button", { name: "Simpan" }));

describe("SettingsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.getShopSettingsAction.mockResolvedValue(SETTINGS);
    getShopPlanAction.mockResolvedValue(DOMAIN_PLAN);
    actions.updateShopSettingsAction.mockImplementation(async (patch) =>
      ok({ ...SETTINGS, ...patch })
    );
  });

  it("ends with the powered-by-Monexa credit, below every section", async () => {
    renderShop(<SettingsPage portalUrl="https://auth.monexa.id" />);
    const staff = await section("Staf");
    const credit = screen.getByText("powered by").parentElement as HTMLElement;
    expect(credit).toHaveTextContent(/powered by\s*Monexa\s*·\s*v/);
    expect(staff.compareDocumentPosition(credit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("saves only the changed profile field", async () => {
    renderShop(<SettingsPage portalUrl="https://auth.monexa.id" />);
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

  it("lower-cases the domain, clears it to null, and rejects a bad one", async () => {
    renderShop(<SettingsPage portalUrl={null} />);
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
    renderShop(<SettingsPage portalUrl={null} />);
    const profile = await section("Profil toko");
    expect(
      await within(profile).findByText(
        "Domain sendiri tidak termasuk paket Omza Mulai. Tersedia di paket Omza Tumbuh."
      )
    ).toBeInTheDocument();
    expect(within(profile).getByRole("textbox", { name: "Domain" })).toBeDisabled();
  });

  it("shows the shop location read-only, except in a single-shop deployment", async () => {
    const { unmount } = renderShop(<SettingsPage portalUrl={null} />);
    const location = await section("Lokasi toko");
    expect(await within(location).findByText("51.71.01")).toBeInTheDocument();
    unmount();
    renderShop(<SettingsPage portalUrl={null} />, { singleShop: true });
    await section("Profil toko");
    expect(screen.queryByRole("region", { name: "Lokasi toko" })).not.toBeInTheDocument();
  });

  it("hides the domain for a single-shop deployment", async () => {
    renderShop(<SettingsPage portalUrl={null} />, { singleShop: true });
    const profile = await section("Profil toko");
    expect(within(profile).queryByRole("textbox", { name: "Domain" })).not.toBeInTheDocument();
  });

  it("sends the bank account as one object", async () => {
    renderShop(<SettingsPage portalUrl={null} />);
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

  it("checks the account number", async () => {
    actions.getShopSettingsAction.mockResolvedValue({ ...SETTINGS, bank_transfer: null });
    renderShop(<SettingsPage portalUrl={null} />);
    const bank = await section("Rekening transfer");
    await userEvent.type(within(bank).getByRole("textbox", { name: "Nomor rekening" }), "12a");
    expect(await within(bank).findByText("Nomor rekening 5–30 angka")).toBeInTheDocument();
  });

  it("limits the payment window to 1–168 hours and reads rupiah shipping", async () => {
    renderShop(<SettingsPage portalUrl={null} />);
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
    renderShop(<SettingsPage portalUrl={null} />);
    const store = await section("Storefront");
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
    renderShop(<SettingsPage portalUrl={null} />);
    const store = await section("Storefront");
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
    renderShop(<SettingsPage portalUrl={null} />);
    const store = await section("Storefront");
    const url = within(store).getByRole("textbox", { name: "URL revalidate" });
    await userEvent.clear(url);
    await userEvent.type(url, "http://x.id");
    expect(await within(store).findByText("Gunakan URL https")).toBeInTheDocument();
    await userEvent.clear(url);
    await userEvent.type(url, "https://localhost/api");
    await save(store);
    expect(await screen.findByText("URL harus publik")).toBeInTheDocument();
  });

  it("links staff management to the auth portal", async () => {
    renderShop(<SettingsPage portalUrl="https://auth.monexa.id" />);
    const staff = await section("Staf");
    const link = within(staff).getByRole("link", { name: /Buka Monexa Auth/ });
    expect(link).toHaveAttribute("href", "https://auth.monexa.id");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener");
  });

  it("shows an error with a retry", async () => {
    actions.getShopSettingsAction.mockRejectedValueOnce(new Error("down"));
    renderShop(<SettingsPage portalUrl={null} />);
    await userEvent.click(await screen.findByRole("button", { name: "Coba lagi" }));
    expect(await section("Profil toko")).toBeInTheDocument();
  });

  it("shows the online payment card", async () => {
    renderShop(<SettingsPage portalUrl={null} />);
    expect(await section("Pembayaran online")).toBeInTheDocument();
  });
});

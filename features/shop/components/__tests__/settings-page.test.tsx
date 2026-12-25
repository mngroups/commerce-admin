import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PAYMENT_ACCOUNT, SETTINGS } from "@/test-utils/fixtures/shop";
import { OWNER, renderShop } from "@/test-utils/render-shop";

const getShopSettingsAction = vi.fn();
vi.mock("../../actions/shop.actions", () => ({ getShopSettingsAction }));
const getPaymentAccountAction = vi.fn();
vi.mock("../../actions/payment-account.actions", () => ({ getPaymentAccountAction }));

const { SettingsPage } = await import("../settings-page");

const ALL = [...OWNER, "shop.staff:manage", "shop.billing:view"];

const group = (name: string) => screen.getByRole("region", { name });
const rows = (name: string) =>
  within(group(name))
    .getAllByRole("link")
    .map((a) => [a.querySelector("span span")?.textContent, a.getAttribute("href")]);

describe("SettingsPage (overview)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getShopSettingsAction.mockResolvedValue(SETTINGS);
    getPaymentAccountAction.mockResolvedValue({ available: true, account: null });
  });

  it("flags a Midtrans account without a Client Key, linking to Pembayaran", async () => {
    getPaymentAccountAction.mockResolvedValue({
      available: true,
      account: { ...PAYMENT_ACCOUNT, provider: "midtrans" },
    });
    renderShop(<SettingsPage />, { permissions: ALL });
    expect(
      await screen.findByText("Pembeli masih membayar di halaman Midtrans")
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Buka Pembayaran" })).toHaveAttribute(
      "href",
      "/pengaturan/pembayaran"
    );
  });

  it("lists one row per topic, each linking to its sub-page", () => {
    renderShop(<SettingsPage />, { permissions: ALL });
    expect(screen.getByRole("heading", { level: 1, name: "Pengaturan" })).toBeInTheDocument();
    expect(rows("Toko")).toEqual([
      ["Profil toko", "/pengaturan/toko"],
      ["Pembayaran", "/pengaturan/pembayaran"],
      ["Pengiriman & pesanan", "/pengaturan/pengiriman"],
      ["Pemasaran", "/pengaturan/pemasaran"],
      ["Info toko & AI", "/pengaturan/info-toko"],
    ]);
    expect(rows("Akun & langganan")).toEqual([
      ["Paket", "/pengaturan/paket"],
      ["Staf", "/pengaturan/staf"],
      ["Tagihan", "/pengaturan/tagihan"],
      ["Tampilan toko", "/tampilan-toko"],
    ]);
  });

  it("shows a short status from the loaded settings", async () => {
    renderShop(<SettingsPage />, { permissions: ALL });
    expect(await screen.findByText(SETTINGS.name)).toBeInTheDocument();
    expect(screen.getByText(`Rekening ${SETTINGS.bank_transfer?.bank}`)).toBeInTheDocument();
    expect(screen.getByText(`Batas bayar ${SETTINGS.order_expiry_hours} jam`)).toBeInTheDocument();
  });

  it("says when no bank account is set", async () => {
    getShopSettingsAction.mockResolvedValue({ ...SETTINGS, bank_transfer: null });
    renderShop(<SettingsPage />);
    expect(await screen.findByText("Rekening belum diisi")).toBeInTheDocument();
  });

  it("hides rows the user cannot open", () => {
    renderShop(<SettingsPage />);
    expect(rows("Akun & langganan")).toEqual([
      ["Paket", "/pengaturan/paket"],
      ["Tampilan toko", "/tampilan-toko"],
    ]);
  });

  it("drops a group with no row the user can open", () => {
    renderShop(<SettingsPage />, { permissions: ["shop.product:manage"] });
    expect(screen.queryByRole("region", { name: "Toko" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Akun & langganan" })).not.toBeInTheDocument();
  });

  it("hides SaaS-only rows in a single-shop deployment", () => {
    renderShop(<SettingsPage />, { permissions: ALL, singleShop: true });
    expect(rows("Akun & langganan")).toEqual([
      ["Staf", "/pengaturan/staf"],
      ["Tagihan", "/pengaturan/tagihan"],
    ]);
    expect(within(group("Toko")).getByText("Nama dan zona waktu")).toBeInTheDocument();
  });

  it("says when the shop is in mode uji, and only then", async () => {
    getShopSettingsAction.mockResolvedValue({ ...SETTINGS, is_sandbox: true });
    const { unmount } = renderShop(<SettingsPage />);
    expect(await screen.findByText(/Toko ini untuk uji coba/)).toBeInTheDocument();
    unmount();
    getShopSettingsAction.mockResolvedValue(SETTINGS);
    renderShop(<SettingsPage />);
    await screen.findByText(SETTINGS.name);
    expect(screen.queryByTestId("settings-notices")).not.toBeInTheDocument();
  });

  it("lists the masa awal rules above the rows for a trial shop, not for a frozen or graduated one", async () => {
    getShopSettingsAction.mockResolvedValue({ ...SETTINGS, in_trial: true });
    const { unmount } = renderShop(<SettingsPage />);
    expect(await screen.findByText("Toko di masa awal")).toBeInTheDocument();
    expect(screen.getByTestId("settings-notices")).toBeInTheDocument();
    unmount();
    getShopSettingsAction.mockResolvedValue({
      ...SETTINGS,
      in_trial: true,
      orders_frozen: { at: "2026-12-20T00:00:00Z", reason: "operator" },
    });
    renderShop(<SettingsPage />);
    await screen.findByText(SETTINGS.name);
    expect(screen.queryByText("Toko di masa awal")).not.toBeInTheDocument();
    expect(screen.queryByTestId("settings-notices")).not.toBeInTheDocument();
  });

  it("ends with the powered-by-Monexa credit, below every row", () => {
    renderShop(<SettingsPage />, { permissions: ALL });
    const credit = screen.getByText("powered by").parentElement as HTMLElement;
    expect(credit).toHaveTextContent(/powered by\s*Monexa\s*·\s*v/);
    const last = group("Akun & langganan");
    expect(last.compareDocumentPosition(credit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

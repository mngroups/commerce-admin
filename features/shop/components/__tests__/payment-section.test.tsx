import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PAYMENT_ACCOUNT, SETTINGS } from "@/test-utils/fixtures/shop";
import { waitForModalClosed } from "@/test-utils/modal";
import { fail, ok } from "@/test-utils/query";
import { OWNER, renderShop } from "@/test-utils/render-shop";

const actions = {
  getPaymentAccountAction: vi.fn(),
  connectPaymentAccountAction: vi.fn(),
  disconnectPaymentAccountAction: vi.fn(),
};
vi.mock("../../actions/payment-account.actions", () => actions);
const consentActions = { getRefundConsentAction: vi.fn() };
vi.mock("../../actions/refund-consent.actions", () => consentActions);
const getShopSettingsAction = vi.fn();
vi.mock("../../actions/shop.actions", () => ({ getShopSettingsAction }));

const { PaymentSection } = await import("../payment-section");

/** The card once its data has loaded (the skeleton is gone). */
async function card() {
  const region = await screen.findByRole("region", { name: "Pembayaran online" });
  await waitFor(() =>
    expect(within(region).queryByTestId("payment-skeleton")).not.toBeInTheDocument()
  );
  return region;
}

/** A new shop starts on Midtrans: pick Xendit to reach its fields. */
async function pickXendit(region: HTMLElement) {
  await userEvent.click(within(region).getByRole("radio", { name: "Xendit" }));
}

const NEEDS_REFUNDS =
  "Toko baru perlu gateway yang bisa mengembalikan dana otomatis. Pakai Midtrans dulu.";

describe("PaymentSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.getPaymentAccountAction.mockResolvedValue({ available: true, account: null });
    getShopSettingsAction.mockResolvedValue(SETTINGS);
    consentActions.getRefundConsentAction.mockResolvedValue({
      required: false,
      version: "2026-12-22",
      consent: null,
      current: false,
    });
    actions.connectPaymentAccountAction.mockResolvedValue(ok(PAYMENT_ACCOUNT));
    actions.disconnectPaymentAccountAction.mockResolvedValue(ok(null));
  });

  it("starts a shop without a gateway on Midtrans, listed first and recommended", async () => {
    renderShop(<PaymentSection />);
    const region = await card();
    const [first, second] = within(region).getAllByRole("radio");
    expect(first).toHaveAccessibleName("Midtrans");
    expect(first).toBeChecked();
    expect(first).toHaveAccessibleDescription("Disarankan untuk toko baru");
    expect(second).toHaveAccessibleName("Xendit");
    expect(second).not.toHaveAccessibleDescription();
    expect(within(region).getByText("Disarankan untuk toko baru")).toBeVisible();
    expect(within(region).getByLabelText("Server Key")).toBeInTheDocument();
  });

  it("shows the connect form when no account is connected", async () => {
    renderShop(<PaymentSection />);
    const region = await card();
    expect(within(region).getByText(/QRIS, virtual account, atau e-wallet/)).toBeInTheDocument();
    await pickXendit(region);
    expect(within(region).getByLabelText("Secret API Key")).toHaveAttribute("type", "password");
    expect(within(region).getByLabelText("Callback Verification Token")).toHaveAttribute(
      "type",
      "password"
    );
  });

  it("shows the consent card under the gateway form, and scrolls to it once a gateway is connected", async () => {
    consentActions.getRefundConsentAction.mockResolvedValue({
      required: true,
      version: "2026-12-22",
      consent: null,
      current: false,
    });
    const scrollIntoView = vi.fn();
    window.HTMLElement.prototype.scrollIntoView = scrollIntoView;
    renderShop(<PaymentSection />);
    const region = await card();
    const consent = await screen.findByRole("region", { name: "Persetujuan pengembalian dana" });
    expect(region.compareDocumentPosition(consent) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(scrollIntoView).not.toHaveBeenCalled();
    await pickXendit(region);
    await userEvent.type(within(region).getByLabelText("Secret API Key"), "xnd_dev_1");
    await userEvent.type(within(region).getByLabelText("Callback Verification Token"), "cb-1");
    await userEvent.click(within(region).getByRole("button", { name: "Hubungkan Xendit" }));
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalled());
    expect(scrollIntoView.mock.contexts[0]).toHaveProperty("id", "refund-consent");
  });

  it("validates both fields", async () => {
    renderShop(<PaymentSection />);
    const region = await card();
    await pickXendit(region);
    const connect = within(region).getByRole("button", { name: "Hubungkan Xendit" });
    expect(connect).toBeDisabled();
    await userEvent.type(within(region).getByLabelText("Secret API Key"), "x");
    await userEvent.clear(within(region).getByLabelText("Secret API Key"));
    expect(await within(region).findByText("Wajib diisi")).toBeInTheDocument();
  });

  it("connects and shows the webhook url", async () => {
    renderShop(<PaymentSection />);
    const region = await card();
    await pickXendit(region);
    await userEvent.type(within(region).getByLabelText("Secret API Key"), "xnd_dev_1");
    await userEvent.type(within(region).getByLabelText("Callback Verification Token"), "cb-1");
    await userEvent.click(within(region).getByRole("button", { name: "Hubungkan Xendit" }));
    await waitFor(() =>
      expect(actions.connectPaymentAccountAction).toHaveBeenCalledWith({
        provider: "xendit",
        secret_key: "xnd_dev_1",
        callback_token: "cb-1",
      })
    );
    expect(await screen.findByText("Xendit terhubung")).toBeInTheDocument();
    // A webhook has already arrived: its URL waits under Lanjutan.
    const advanced = await within(region).findByRole("button", { name: /^Lanjutan/ });
    expect(advanced).toHaveAttribute("aria-expanded", "false");
    expect(within(region).queryByText(PAYMENT_ACCOUNT.webhook_url)).not.toBeInTheDocument();
    await userEvent.click(advanced);
    expect(within(region).getByText(PAYMENT_ACCOUNT.webhook_url)).toBeInTheDocument();
    expect(within(region).queryByLabelText("Secret API Key")).not.toBeInTheDocument();
  });

  it("connects Midtrans with its server key and Signature Secret Key", async () => {
    const midtrans = {
      ...PAYMENT_ACCOUNT,
      provider: "midtrans" as const,
      last_webhook_at: null,
      webhook_url: "https://api.toko.test/store/v1/payments/webhook/midtrans/acc-2",
    };
    actions.connectPaymentAccountAction.mockResolvedValue(ok(midtrans));
    renderShop(<PaymentSection />);
    const region = await card();
    await userEvent.click(within(region).getByRole("radio", { name: "Midtrans" }));
    expect(within(region).queryByLabelText("Secret API Key")).not.toBeInTheDocument();
    expect(within(region).getByText(/Server key sandbox diawali SB-/)).toBeInTheDocument();
    const connect = within(region).getByRole("button", { name: "Hubungkan Midtrans" });
    expect(connect).toBeDisabled();
    await userEvent.type(within(region).getByLabelText("Server Key"), "SB-Mid-server-1");
    expect(connect).toBeDisabled();
    expect(within(region).getByLabelText("Signature Secret Key")).toHaveAttribute(
      "type",
      "password"
    );
    await userEvent.type(within(region).getByLabelText("Signature Secret Key"), "sig-1");
    expect(connect).toBeDisabled();
    await userEvent.type(within(region).getByLabelText("Client Key"), "SB-Mid-client-1");
    await userEvent.click(connect);
    await waitFor(() =>
      expect(actions.connectPaymentAccountAction).toHaveBeenCalledWith({
        provider: "midtrans",
        server_key: "SB-Mid-server-1",
        signature_key: "sig-1",
        client_key: "SB-Mid-client-1",
      })
    );
    expect(await screen.findByText("Midtrans terhubung")).toBeInTheDocument();
    expect(await within(region).findByText(/Midtrans · Terhubung sejak/)).toBeInTheDocument();
    expect(within(region).getByText(/Payment → Notification URL/)).toBeInTheDocument();
    expect(within(region).getByText(/test notifikasi dari dasbor Midtrans/)).toBeInTheDocument();
    expect(within(region).getByText(/Hubungkan ulang dengan Client Key/)).toBeInTheDocument();
  });

  it("sends the Client Key, and says buyers pay in a popup", async () => {
    const midtrans = {
      ...PAYMENT_ACCOUNT,
      provider: "midtrans" as const,
      client_key: "SB-Mid-client-1",
    };
    actions.connectPaymentAccountAction.mockResolvedValue(ok(midtrans));
    renderShop(<PaymentSection />);
    const region = await card();
    await userEvent.click(within(region).getByRole("radio", { name: "Midtrans" }));
    await userEvent.type(within(region).getByLabelText("Server Key"), "SB-Mid-server-1");
    await userEvent.type(within(region).getByLabelText("Signature Secret Key"), "sig-1");
    await userEvent.type(within(region).getByLabelText("Client Key"), "SB-Mid-client-1");
    await userEvent.click(within(region).getByRole("button", { name: "Hubungkan Midtrans" }));
    await waitFor(() =>
      expect(actions.connectPaymentAccountAction).toHaveBeenCalledWith(
        expect.objectContaining({ client_key: "SB-Mid-client-1" })
      )
    );
    expect(
      await within(region).findByText("Pembeli membayar lewat popup di halaman toko.")
    ).toBeInTheDocument();
  });

  it("requires the Client Key for Midtrans", async () => {
    renderShop(<PaymentSection />);
    const region = await card();
    await userEvent.click(within(region).getByRole("radio", { name: "Midtrans" }));
    const clientKey = within(region).getByLabelText("Client Key");
    await userEvent.type(clientKey, "x");
    await userEvent.clear(clientKey);
    expect(await within(region).findByText("Client Key wajib diisi")).toBeInTheDocument();
    expect(within(region).getByRole("button", { name: "Hubungkan Midtrans" })).toBeDisabled();
    expect(actions.connectPaymentAccountAction).not.toHaveBeenCalled();
  });

  it("goes back to the Xendit fields when switching back", async () => {
    renderShop(<PaymentSection />);
    const region = await card();
    await userEvent.click(within(region).getByRole("radio", { name: "Midtrans" }));
    await userEvent.type(within(region).getByLabelText("Server Key"), "SB-1");
    await userEvent.click(within(region).getByRole("radio", { name: "Xendit" }));
    expect(within(region).getByLabelText("Secret API Key")).toHaveValue("");
    expect(within(region).queryByLabelText("Server Key")).not.toBeInTheDocument();
  });

  it("shows the API's 422 message", async () => {
    actions.connectPaymentAccountAction.mockResolvedValue(fail("Kunci API Xendit tidak valid"));
    renderShop(<PaymentSection />);
    const region = await card();
    await pickXendit(region);
    await userEvent.type(within(region).getByLabelText("Secret API Key"), "xnd_bad");
    await userEvent.type(within(region).getByLabelText("Callback Verification Token"), "cb");
    await userEvent.click(within(region).getByRole("button", { name: "Hubungkan Xendit" }));
    expect(await screen.findByText("Kunci API Xendit tidak valid")).toBeInTheDocument();
  });

  it("shows why a new shop cannot connect Xendit, and keeps the typed keys", async () => {
    actions.connectPaymentAccountAction.mockResolvedValue(fail(NEEDS_REFUNDS));
    renderShop(<PaymentSection />);
    const region = await card();
    await pickXendit(region);
    await userEvent.type(within(region).getByLabelText("Secret API Key"), "xnd_dev_1");
    await userEvent.type(within(region).getByLabelText("Callback Verification Token"), "cb-1");
    await userEvent.click(within(region).getByRole("button", { name: "Hubungkan Xendit" }));
    expect(await screen.findByText(NEEDS_REFUNDS)).toBeInTheDocument();
    expect(within(region).getByRole("radio", { name: "Xendit" })).toBeChecked();
    expect(within(region).getByLabelText("Secret API Key")).toHaveValue("xnd_dev_1");
    expect(within(region).getByLabelText("Callback Verification Token")).toHaveValue("cb-1");
  });

  it("shows the connected state and copies the webhook url", async () => {
    actions.getPaymentAccountAction.mockResolvedValue({
      available: true,
      account: PAYMENT_ACCOUNT,
    });
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    renderShop(<PaymentSection />);
    const region = await card();
    expect(within(region).getByText(/Terhubung sejak 11 Des 2026/)).toBeInTheDocument();
    expect(within(region).queryByText("Belum ada webhook masuk")).not.toBeInTheDocument();
    expect(within(region).queryByRole("button", { name: "Salin URL" })).not.toBeInTheDocument();
    expect(
      await within(region).findByText(/Webhook terakhir diterima: 11 Des 2026, 11.30/)
    ).toBeInTheDocument();
    await userEvent.click(within(region).getByRole("button", { name: /^Lanjutan/ }));
    expect(within(region).getByText(/Invoices paid/)).toBeInTheDocument();
    await userEvent.click(within(region).getByRole("button", { name: "Salin URL" }));
    expect(writeText).toHaveBeenCalledWith(PAYMENT_ACCOUNT.webhook_url);
    expect(await screen.findByText("URL disalin")).toBeInTheDocument();
  });

  it("warns when no webhook has arrived", async () => {
    actions.getPaymentAccountAction.mockResolvedValue({
      available: true,
      account: { ...PAYMENT_ACCOUNT, last_webhook_at: null },
    });
    renderShop(<PaymentSection />);
    const region = await card();
    expect(within(region).getByText("Belum ada webhook masuk")).toBeInTheDocument();
    // Lanjutan opens by itself, so the URL to paste is in sight.
    expect(within(region).getByRole("button", { name: /^Lanjutan/ })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    expect(within(region).getByText(PAYMENT_ACCOUNT.webhook_url)).toBeInTheDocument();
    expect(within(region).getByRole("button", { name: "Salin URL" })).toBeInTheDocument();
  });

  it("replaces a Midtrans key starting on the Midtrans fields, and names Midtrans on disconnect", async () => {
    actions.getPaymentAccountAction.mockResolvedValue({
      available: true,
      account: { ...PAYMENT_ACCOUNT, provider: "midtrans" },
    });
    renderShop(<PaymentSection />);
    const region = await card();
    await userEvent.click(within(region).getByRole("button", { name: "Ganti kunci" }));
    expect(within(region).getByRole("radio", { name: "Midtrans" })).toBeChecked();
    expect(within(region).getByLabelText("Server Key")).toBeInTheDocument();
    await userEvent.click(within(region).getByRole("button", { name: "Batal" }));
    await userEvent.click(within(region).getByRole("button", { name: "Putuskan" }));
    expect(await screen.findByRole("dialog", { name: "Putuskan Midtrans?" })).toBeInTheDocument();
  });

  it("replaces the keys with Ganti kunci, keeping Xendit preselected", async () => {
    actions.getPaymentAccountAction.mockResolvedValue({
      available: true,
      account: PAYMENT_ACCOUNT,
    });
    renderShop(<PaymentSection />);
    const region = await card();
    await userEvent.click(within(region).getByRole("button", { name: "Ganti kunci" }));
    expect(within(region).getByRole("radio", { name: "Xendit" })).toBeChecked();
    expect(within(region).getByLabelText("Secret API Key")).toBeInTheDocument();
    await userEvent.click(within(region).getByRole("button", { name: "Batal" }));
    expect(within(region).queryByLabelText("Secret API Key")).not.toBeInTheDocument();
  });

  it("disconnects after confirming", async () => {
    actions.getPaymentAccountAction.mockResolvedValue({
      available: true,
      account: PAYMENT_ACCOUNT,
    });
    renderShop(<PaymentSection />);
    const region = await card();
    await userEvent.click(within(region).getByRole("button", { name: "Putuskan" }));
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText(
        "Kunci disimpan sampai pesanan yang menunggu pembayaran selesai, lalu dihapus."
      )
    ).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Putuskan" }));
    await waitFor(() => expect(actions.disconnectPaymentAccountAction).toHaveBeenCalled());
    await waitForModalClosed();
    expect(await screen.findByText("Xendit diputuskan")).toBeInTheDocument();
    expect(await within(region).findByLabelText("Server Key")).toBeInTheDocument();
  });

  it("shows the unavailable state on 503", async () => {
    actions.getPaymentAccountAction.mockResolvedValue({ available: false });
    renderShop(<PaymentSection />);
    const region = await card();
    expect(within(region).getByText("Pembayaran online belum tersedia")).toBeInTheDocument();
    expect(within(region).queryByRole("radio")).not.toBeInTheDocument();
  });

  it("hides the card without shop.settings:manage", async () => {
    renderShop(<PaymentSection />, {
      permissions: OWNER.filter((p) => p !== "shop.settings:manage"),
    });
    await waitFor(() => expect(actions.getPaymentAccountAction).not.toHaveBeenCalled());
    expect(screen.queryByRole("region", { name: "Pembayaran online" })).not.toBeInTheDocument();
  });

  it("asks for production keys outside mode uji", async () => {
    renderShop(<PaymentSection />);
    expect(await within(await card()).findByText(/Pakai key production/)).toBeInTheDocument();
  });

  it("asks for sandbox keys in mode uji", async () => {
    getShopSettingsAction.mockResolvedValue({ ...SETTINGS, is_sandbox: true });
    renderShop(<PaymentSection />);
    expect(
      await within(await card()).findByText(/Toko ini mode uji: pakai key sandbox/)
    ).toBeInTheDocument();
  });
});

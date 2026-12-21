import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ORDER } from "@/test-utils/fixtures/order";
import { waitForModalClosed } from "@/test-utils/modal";
import { fail, ok } from "@/test-utils/query";
import { OWNER, renderShop } from "@/test-utils/render-shop";

import type { Order } from "../../schema";

const actions = {
  getOrderAction: vi.fn(),
  confirmPaymentAction: vi.fn(),
  shipOrderAction: vi.fn(),
  completeOrderAction: vi.fn(),
  cancelOrderAction: vi.fn(),
  checkPaymentAction: vi.fn(),
};
vi.mock("../../actions/orders.actions", () => actions);
let mobile = false;
vi.mock("@mono/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mono/hooks")>()),
  useIsMobile: () => mobile,
}));

const { OrderDetailPage } = await import("../order-detail-page");

const user = () => userEvent.setup({ pointerEventsCheck: 0 });
const withOrder = (over: Partial<Order>) =>
  actions.getOrderAction.mockResolvedValue({ ...ORDER, ...over });

describe("OrderDetailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mobile = false;
    actions.getOrderAction.mockResolvedValue(ORDER);
  });

  it("shows the order: lines, totals, buyer, address, payment, shipment and timeline", async () => {
    renderShop(<OrderDetailPage id="o1" />);
    expect(screen.getByTestId("order-detail-skeleton")).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "INV/261210/0001" })).toBeInTheDocument();
    expect(screen.getByText("Menunggu pembayaran")).toBeInTheDocument();
    const lines = screen.getByRole("region", { name: "Barang" });
    expect(within(lines).getByText("Kaos Polos")).toBeInTheDocument();
    expect(within(lines).getByText("KAOS-M")).toBeInTheDocument();
    const totals = screen.getByRole("region", { name: "Ringkasan" });
    expect(within(totals).getByText("Diskon (HEMAT10)")).toBeInTheDocument();
    expect(within(totals).getByText("−Rp 24.500")).toBeInTheDocument();
    expect(within(totals).getByText("Rp 235.500")).toBeInTheDocument();
    const buyer = screen.getByRole("region", { name: "Pembeli" });
    expect(within(buyer).getByText("budi@contoh.id")).toBeInTheDocument();
    expect(within(buyer).getByText("Jl. Mawar 1")).toBeInTheDocument();
    expect(within(buyer).getByText("DKI Jakarta 12810")).toBeInTheDocument();
    const timeline = screen.getByRole("region", { name: "Riwayat" });
    expect(within(timeline).getByText("Pembeli")).toBeInTheDocument();
    expect(within(timeline).getByText("Pesanan dibuat")).toBeInTheDocument();
    expect(actions.getOrderAction).toHaveBeenCalledWith("o1");
  });

  it("links to the shipping label once the order has a waybill", async () => {
    withOrder({
      status: "shipped",
      shipment: { courier: "JNE", service: "Reguler", tracking_number: "JNE-1" },
    });
    renderShop(<OrderDetailPage id="o1" />);
    const link = await screen.findByRole("link", { name: "Cetak label" });
    expect(link).toHaveAttribute("href", "/label/o1");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("hides the label link without a waybill", async () => {
    renderShop(<OrderDetailPage id="o1" />);
    await screen.findByRole("heading", { name: "INV/261210/0001" });
    expect(screen.queryByRole("link", { name: "Cetak label" })).not.toBeInTheDocument();
  });

  it("shows the ledger when there is one", async () => {
    withOrder({
      status: "paid",
      ledger: [{ type: "sale", amount: 235500, occurred_at: "2026-12-10T03:00:00Z" }],
    });
    renderShop(<OrderDetailPage id="o1" />);
    const ledger = await screen.findByRole("region", { name: "Pembukuan" });
    expect(within(ledger).getByText("Penjualan")).toBeInTheDocument();
  });

  it("confirms payment after showing the amount", async () => {
    actions.confirmPaymentAction.mockResolvedValue(ok({ ...ORDER, status: "paid" }));
    renderShop(<OrderDetailPage id="o1" />);
    await user().click(await screen.findByRole("button", { name: "Konfirmasi pembayaran" }));
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText("Pastikan transfer Rp 235.500 sudah masuk")
    ).toBeInTheDocument();
    await user().click(within(dialog).getByRole("button", { name: "Konfirmasi" }));
    await waitFor(() => expect(actions.confirmPaymentAction).toHaveBeenCalledWith("o1"));
    expect(await screen.findByText("Pembayaran dikonfirmasi")).toBeInTheDocument();
    await waitFor(() => expect(actions.getOrderAction).toHaveBeenCalledTimes(2));
  });

  it("check marks a Xendit order paid", async () => {
    const xendit = { ...ORDER, payment: { ...ORDER.payment, method: "xendit" } };
    actions.getOrderAction.mockResolvedValue(xendit);
    actions.checkPaymentAction.mockResolvedValue(ok({ ...xendit, status: "paid" }));
    renderShop(<OrderDetailPage id="o1" />);
    expect(await screen.findByText("Xendit")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Konfirmasi pembayaran" })).not.toBeInTheDocument();
    await user().click(screen.getByRole("button", { name: "Periksa pembayaran" }));
    await waitFor(() => expect(actions.checkPaymentAction).toHaveBeenCalledWith("o1"));
    expect(await screen.findByText("Pembayaran diterima")).toBeInTheDocument();
    await waitFor(() => expect(actions.getOrderAction).toHaveBeenCalledTimes(2));
  });

  it("check with no payment toasts Belum ada pembayaran masuk", async () => {
    const xendit = { ...ORDER, payment: { ...ORDER.payment, method: "xendit" } };
    actions.getOrderAction.mockResolvedValue(xendit);
    actions.checkPaymentAction.mockResolvedValue(ok(xendit));
    renderShop(<OrderDetailPage id="o1" />);
    await user().click(await screen.findByRole("button", { name: "Periksa pembayaran" }));
    expect(await screen.findByText("Belum ada pembayaran masuk")).toBeInTheDocument();
  });

  it("detail shows the payment method label", async () => {
    renderShop(<OrderDetailPage id="o1" />);
    const pay = await screen.findByRole("region", { name: "Pembayaran & pengiriman" });
    expect(within(pay).getByText("Transfer manual")).toBeInTheDocument();
  });

  it("shows the API's refusal as-is and reloads the order", async () => {
    actions.confirmPaymentAction.mockResolvedValue(fail("Stok habis: kembalikan dana", 409));
    renderShop(<OrderDetailPage id="o1" />);
    await user().click(await screen.findByRole("button", { name: "Konfirmasi pembayaran" }));
    await user().click(
      within(await screen.findByRole("dialog")).getByRole("button", { name: "Konfirmasi" })
    );
    expect(await screen.findByText("Stok habis: kembalikan dana")).toBeInTheDocument();
    await waitFor(() => expect(actions.getOrderAction).toHaveBeenCalledTimes(2));
  });

  it("disables every action while one runs, so a second click sends nothing", async () => {
    let release: (v: unknown) => void = () => {};
    actions.completeOrderAction.mockReturnValue(new Promise((r) => (release = r)));
    withOrder({ status: "shipped" });
    renderShop(<OrderDetailPage id="o1" />);
    const button = await screen.findByRole("button", { name: "Selesaikan" });
    await user().click(button);
    await waitFor(() => expect(button).toBeDisabled());
    await user().click(button);
    expect(actions.completeOrderAction).toHaveBeenCalledTimes(1);
    release(ok({ ...ORDER, status: "completed" }));
    expect(await screen.findByText("Pesanan selesai")).toBeInTheDocument();
  });

  it("ships with a tracking number and the prefilled courier", async () => {
    actions.shipOrderAction.mockResolvedValue(ok({ ...ORDER, status: "shipped" }));
    withOrder({ status: "paid" });
    renderShop(<OrderDetailPage id="o1" />);
    await user().click(await screen.findByRole("button", { name: "Kirim pesanan" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("textbox", { name: "Kurir" })).toHaveValue("Flat");
    const resi = within(dialog).getByRole("textbox", { name: "Nomor resi" });
    await user().type(resi, "x");
    await user().clear(resi);
    expect(await within(dialog).findByText("Nomor resi wajib diisi")).toBeInTheDocument();
    await user().type(resi, " JP123 ");
    await user().click(within(dialog).getByRole("button", { name: "Kirim" }));
    await waitFor(() =>
      expect(actions.shipOrderAction).toHaveBeenCalledWith("o1", {
        courier: "Flat",
        tracking_number: "JP123",
      })
    );
    expect(await screen.findByText("Pesanan dikirim")).toBeInTheDocument();
    await waitForModalClosed();
  });

  it("cancels an unpaid order without the refund switch", async () => {
    actions.cancelOrderAction.mockResolvedValue(ok({ ...ORDER, status: "cancelled" }));
    renderShop(<OrderDetailPage id="o1" />);
    await user().click(await screen.findByRole("button", { name: "Batalkan" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).queryByRole("switch")).not.toBeInTheDocument();
    await user().type(
      within(dialog).getByRole("textbox", { name: "Alasan" }),
      "Pembeli minta batal"
    );
    await user().click(within(dialog).getByRole("button", { name: "Batalkan pesanan" }));
    await waitFor(() =>
      expect(actions.cancelOrderAction).toHaveBeenCalledWith("o1", {
        reason: "Pembeli minta batal",
        refunded: false,
      })
    );
    expect(await screen.findByText("Pesanan dibatalkan")).toBeInTheDocument();
  });

  it("asks whether a paid order was refunded", async () => {
    actions.cancelOrderAction.mockResolvedValue(ok({ ...ORDER, status: "refunded" }));
    withOrder({ status: "paid" });
    renderShop(<OrderDetailPage id="o1" />);
    await user().click(await screen.findByRole("button", { name: "Batalkan" }));
    const dialog = await screen.findByRole("dialog");
    await user().type(within(dialog).getByRole("textbox", { name: "Alasan" }), "Stok habis");
    await user().click(
      within(dialog).getByRole("switch", { name: "Dana sudah dikembalikan ke pembeli" })
    );
    await user().click(within(dialog).getByRole("button", { name: "Batalkan pesanan" }));
    await waitFor(() =>
      expect(actions.cancelOrderAction).toHaveBeenCalledWith("o1", {
        reason: "Stok habis",
        refunded: true,
      })
    );
  });

  it("shows no actions without shop.order:manage", async () => {
    renderShop(<OrderDetailPage id="o1" />, {
      permissions: OWNER.filter((p) => p !== "shop.order:manage"),
    });
    await screen.findByRole("heading", { name: "INV/261210/0001" });
    expect(screen.queryByRole("button", { name: "Konfirmasi pembayaran" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Batalkan" })).not.toBeInTheDocument();
  });

  it("shows only shipping for a marketplace order", async () => {
    withOrder({ status: "paid", channel: { id: "ch2", type: "shopee", name: "Shopee" } });
    renderShop(<OrderDetailPage id="o1" />);
    expect(await screen.findByRole("button", { name: "Kirim pesanan" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Batalkan" })).not.toBeInTheDocument();
  });

  it("wraps a long address on mobile", async () => {
    mobile = true;
    const long = "Jl. Raya Lingkar Selatan Kompleks Pergudangan Blok AA Nomor 123456789012345";
    withOrder({ address: { ...ORDER.address, line1: long } });
    renderShop(<OrderDetailPage id="o1" />);
    const line = await screen.findByText(long);
    expect(line.className).toMatch(/break-words/);
    expect(line.closest("[class*='min-w-0']")).not.toBeNull();
  });

  it("shows an error with a retry", async () => {
    actions.getOrderAction.mockRejectedValueOnce(new Error("down"));
    renderShop(<OrderDetailPage id="o1" />);
    await user().click(await screen.findByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByRole("heading", { name: "INV/261210/0001" })).toBeInTheDocument();
  });
});

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { COD_ORDER } from "@/test-utils/fixtures/order";
import { ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";
import type { Order } from "../../schema";

const actions = {
  getOrderAction: vi.fn(),
  acceptOrderAction: vi.fn(),
  cancelOrderAction: vi.fn(),
};
vi.mock("../../actions/orders.actions", () => actions);
const { OrderDetailPage } = await import("../order-detail-page");

const user = userEvent.setup({ pointerEventsCheck: 0 });
const open = async (over: Partial<Order> = {}) => {
  actions.getOrderAction.mockResolvedValue({ ...COD_ORDER, ...over });
  renderShop(<OrderDetailPage id="o1" />);
  await screen.findByRole("heading", { name: COD_ORDER.number });
};
const region = (name: string) => within(screen.getByRole("region", { name }));
const dialog = async () => within(await screen.findByRole("dialog"));

describe("a COD order", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows the buyer's record before accepting", async () => {
    await open();
    const buyer = region("Pembeli");
    expect(buyer.getByText("3 pesanan selesai, 1 ditolak")).toBeInTheDocument();
    expect(buyer.getByRole("link", { name: /WhatsApp/ })).toHaveAttribute(
      "href",
      "https://wa.me/6281234567890"
    );
  });

  it("shows what the courier will collect", async () => {
    await open();
    const payment = region("Pembayaran & pengiriman");
    expect(payment.getByText("Tagih ke pembeli")).toBeInTheDocument();
    expect(payment.getByText("Rp 168.500")).toBeInTheDocument();
    expect(screen.getAllByText("COD").length).toBeGreaterThan(0);
  });

  it("shows the payment deadline as Batas konfirmasi", async () => {
    await open();
    const payment = region("Pembayaran & pengiriman");
    expect(payment.getByText("Batas konfirmasi")).toBeInTheDocument();
    expect(payment.queryByText("Batas bayar")).toBeNull();
  });

  it("accepts after a confirmation that names the buyer's record", async () => {
    actions.acceptOrderAction.mockResolvedValue(ok({ ...COD_ORDER, status: "processing" }));
    await open();
    await user.click(screen.getByRole("button", { name: "Terima pesanan" }));
    const modal = await dialog();
    expect(modal.getByText(/3 pesanan selesai, 1 ditolak/)).toBeInTheDocument();
    await user.click(modal.getByRole("button", { name: "Terima pesanan" }));
    await waitFor(() => expect(actions.acceptOrderAction).toHaveBeenCalledWith("o1"));
  });

  it("rejects with a reason and never asks about a refund", async () => {
    actions.cancelOrderAction.mockResolvedValue(ok({ ...COD_ORDER, status: "cancelled" }));
    await open();
    await user.click(screen.getByRole("button", { name: "Tolak" }));
    const modal = await dialog();
    expect(modal.getByText("Tolak pesanan?")).toBeInTheDocument();
    expect(modal.queryByText("Dana sudah dikembalikan ke pembeli")).toBeNull();
    await user.type(modal.getByLabelText("Alasan"), "Stok kosong");
    await user.click(modal.getByRole("button", { name: "Tolak pesanan" }));
    await waitFor(() =>
      expect(actions.cancelOrderAction).toHaveBeenCalledWith("o1", {
        reason: "Stok kosong",
        refunded: false,
      })
    );
  });

  it("asks no refund question when cancelling an accepted COD order", async () => {
    await open({ status: "processing", can_book: true });
    expect(screen.queryByRole("button", { name: /resi manual|Kirim pesanan/ })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Batalkan" }));
    const modal = await dialog();
    expect(modal.queryByText("Dana sudah dikembalikan ke pembeli")).toBeNull();
  });

  it.each(["cancelled", "returning", "returned"] as const)(
    "asks nothing of the buyer once a COD order is %s",
    async (status) => {
      await open({ status });
      expect(screen.queryByText("Tagih ke pembeli")).toBeNull();
    }
  );

  it("shows no buyer record on a prepaid order", async () => {
    await open({
      payment_method: "manual_transfer",
      payment: { method: "manual_transfer", expires_at: null, paid_at: "2026-12-10T03:00:00Z" },
      buyer_history: null,
      status: "paid",
    });
    expect(screen.queryByText(/pesanan selesai/)).toBeNull();
    expect(screen.queryByText("Tagih ke pembeli")).toBeNull();
  });
});

import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PURCHASE } from "@/test-utils/fixtures/addon";
import { ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

const actions = {
  getPurchaseAction: vi.fn(),
  payPurchaseAction: vi.fn(),
  cancelPurchaseAction: vi.fn(),
};
vi.mock("../../actions/addons.actions", () => actions);

const { PurchaseDetailPage } = await import("../purchase-detail-page");
const user = () => userEvent.setup({ pointerEventsCheck: 0 });

describe("PurchaseDetailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.getPurchaseAction.mockResolvedValue(PURCHASE);
    actions.payPurchaseAction.mockResolvedValue(
      ok({ ...PURCHASE, invoice: { ...PURCHASE.invoice, payment_url: "https://pay.test/inv_2" } })
    );
    actions.cancelPurchaseAction.mockResolvedValue(ok({ ...PURCHASE, status: "cancelled" }));
    vi.spyOn(window, "open").mockImplementation(() => null);
  });

  it("while awaiting payment: Bayar opens a fresh link; Batalkan asks first", async () => {
    renderShop(<PurchaseDetailPage id="p1" />);
    const u = user();
    expect(await screen.findByText("Menunggu pembayaran")).toBeInTheDocument();
    expect(screen.getByText("OMZ/2612/0007")).toBeInTheDocument();
    // A popup blocker may stop window.open after the await: the link is always there too.
    expect(screen.getByRole("link", { name: "Buka halaman pembayaran" })).toHaveAttribute(
      "href",
      "https://pay.test/inv_1"
    );
    await u.click(screen.getByRole("button", { name: "Bayar" }));
    await waitFor(() => expect(actions.payPurchaseAction).toHaveBeenCalledWith("p1"));
    await waitFor(() =>
      expect(window.open).toHaveBeenCalledWith("https://pay.test/inv_2", "_blank", "noopener")
    );
    await u.click(screen.getByRole("button", { name: "Batalkan" }));
    await u.click(await screen.findByRole("button", { name: "Batalkan pembelian" }));
    await waitFor(() => expect(actions.cancelPurchaseAction).toHaveBeenCalledWith("p1"));
  });

  it("Bayar opens the Snap popup when the invoice has one, then refetches", async () => {
    const pay = vi.fn((_t: string, cb: { onClose?: () => void }) => cb.onClose?.());
    window.snap = { pay };
    const popup = {
      provider: "midtrans" as const,
      token: "tok",
      client_key: "SB-k",
      sandbox: true,
    };
    actions.payPurchaseAction.mockResolvedValue(
      ok({ ...PURCHASE, invoice: { ...PURCHASE.invoice, popup } })
    );
    renderShop(<PurchaseDetailPage id="p1" />);
    await user().click(await screen.findByRole("button", { name: "Bayar" }));
    await waitFor(() => expect(pay).toHaveBeenCalledWith("tok", expect.any(Object)));
    await waitFor(() => expect(actions.getPurchaseAction.mock.calls.length).toBeGreaterThan(1));
    expect(window.open).not.toHaveBeenCalled();
    delete window.snap;
  });

  it("once paid: no Bayar or Batalkan; shows the team's note and the answers", async () => {
    actions.getPurchaseAction.mockResolvedValue({
      ...PURCHASE,
      status: "in_progress",
      paid_at: "2026-12-23T05:00:00Z",
      started_at: "2026-12-24T02:00:00Z",
      operator_note: "Akses BM sudah kami terima.",
      operator_note_at: "2026-12-24T02:00:00Z",
      invoice: { ...PURCHASE.invoice, status: "paid", payment_url: null },
    });
    renderShop(<PurchaseDetailPage id="p1" />);
    expect(await screen.findByText("Akses BM sudah kami terima.")).toBeInTheDocument();
    expect(screen.getAllByText("Dikerjakan").length).toBeGreaterThan(0);
    expect(screen.getByText("+6281234567890")).toBeInTheDocument();
    expect(screen.getByText("Rp 100.000")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Bayar" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Batalkan" })).not.toBeInTheDocument();
  });

  it("a cancelled purchase shows its reason", async () => {
    actions.getPurchaseAction.mockResolvedValue({
      ...PURCHASE,
      status: "cancelled",
      cancel_reason: "Tidak dibayar dalam 14 hari",
      cancelled_at: "2027-01-06T00:00:00Z",
    });
    renderShop(<PurchaseDetailPage id="p1" />);
    expect(await screen.findByText("Tidak dibayar dalam 14 hari")).toBeInTheDocument();
  });
});

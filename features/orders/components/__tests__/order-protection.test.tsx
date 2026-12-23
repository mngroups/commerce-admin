import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BOOKABLE, ORDER } from "@/test-utils/fixtures/order";
import { renderShop } from "@/test-utils/render-shop";
import type { Order } from "../../schema";

const actions = { getOrderAction: vi.fn(), cancelOrderAction: vi.fn() };
vi.mock("../../actions/orders.actions", () => actions);
const { OrderDetailPage } = await import("../order-detail-page");

const open = async (over: Partial<Order>) => {
  actions.getOrderAction.mockResolvedValue({ ...BOOKABLE, ...over });
  renderShop(<OrderDetailPage id="o1" />);
  await screen.findByRole("heading", { name: ORDER.number });
};
const panel = () => within(screen.getByRole("region", { name: "Perlindungan pembeli" }));

describe("a protected order", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows its deadline and refund status", async () => {
    await open({
      buyer_protected: true,
      ship_deadline_at: "2026-12-13T03:00:00Z",
      refund: {
        status: "requested",
        amount: 235500,
        failure: null,
        updated_at: "2026-12-14T00:00:00Z",
      },
    });
    expect(panel().getByText(/Kirim sebelum/)).toBeVisible();
    expect(panel().getByText("Dana sedang dikembalikan ke pembeli")).toBeVisible();
    expect(panel().getByText("Rp 235.500")).toBeVisible();
  });

  it("shows why a refund failed, in words, and what to do next", async () => {
    await open({
      buyer_protected: true,
      refund: {
        status: "failed",
        amount: 235500,
        failure: "balance",
        updated_at: "2026-12-14T00:00:00Z",
      },
    });
    expect(panel().getByText("Dana gagal dikembalikan")).toBeVisible();
    expect(panel().getByText("Alasan: Saldo payment gateway tidak cukup")).toBeVisible();
    expect(
      panel().getByText(/Kembalikan dana pembeli sendiri, lalu hubungi tim Omza/)
    ).toBeVisible();
    expect(panel().queryByText(/Kirim sebelum/)).toBeNull();
  });

  it("tells the seller to refund the buyer when the refund is manual", async () => {
    await open({
      buyer_protected: true,
      refund: {
        status: "manual",
        amount: 235500,
        failure: null,
        updated_at: "2026-12-14T00:00:00Z",
      },
    });
    expect(
      panel().getByText("Dana belum dikembalikan: kembalikan sendiri ke pembeli")
    ).toBeVisible();
    expect(
      panel().getByText(/Kembalikan dana pembeli sendiri, lalu hubungi tim Omza/)
    ).toBeVisible();
    expect(panel().queryByText(/oleh tim Omza/)).toBeNull();
  });

  it("shows the ship deadline only while the order can still ship", async () => {
    await open({
      buyer_protected: true,
      status: "cancelled",
      ship_deadline_at: "2026-12-13T03:00:00Z",
      refund: { status: "requested", amount: 1, failure: null, updated_at: "2026-12-14T00:00:00Z" },
    });
    expect(panel().queryByText(/Kirim sebelum/)).toBeNull();
  });

  it("says a protected order without deadline or refund is protected", async () => {
    await open({ buyer_protected: true });
    expect(panel().getByText("Pesanan ini dilindungi.")).toBeVisible();
  });

  it("has no panel for an order that is not protected", async () => {
    await open({});
    expect(screen.queryByRole("region", { name: "Perlindungan pembeli" })).toBeNull();
  });

  it("hides the hand-shipping button when can_ship_manually is false", async () => {
    await open({ can_book: false, can_ship_manually: false });
    expect(screen.queryByRole("button", { name: "Kirim pesanan" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Isi resi manual" })).toBeNull();
  });

  it("keeps the hand-shipping button otherwise", async () => {
    await open({ can_book: false });
    expect(screen.getByRole("button", { name: "Kirim pesanan" })).toBeVisible();
  });
});

describe("cancelling a paid order", () => {
  beforeEach(() => vi.clearAllMocks());
  const user = () => userEvent.setup({ pointerEventsCheck: 0 });
  const cancel = async (over: Partial<Order>) => {
    await open(over);
    await user().click(await screen.findByRole("button", { name: "Batalkan" }));
    return within(await screen.findByRole("dialog"));
  };
  const PAID = (method: string) => ({
    payment: { method, expires_at: null, paid_at: "2026-12-10T00:00:00Z" },
  });

  it.each(["midtrans", "xendit"])(
    "says Omza refunds a protected %s order itself and offers no switch",
    async (method) => {
      actions.cancelOrderAction.mockResolvedValue({ ok: true, data: { ...BOOKABLE } });
      const dialog = await cancel({ buyer_protected: true, ...PAID(method) });
      expect(
        dialog.getByText(/Omza mencoba mengembalikan dana ke pembeli lewat payment gateway/)
      ).toBeVisible();
      expect(dialog.getByText(/Jangan kembalikan sendiri dulu/)).toBeVisible();
      expect(dialog.queryByRole("switch")).toBeNull();
      expect(dialog.queryByText(/lewat rekening Anda/)).toBeNull();
    }
  );

  it("keeps the seller's refund question for a protected manual-transfer order", async () => {
    const dialog = await cancel({ buyer_protected: true, ...PAID("manual_transfer") });
    expect(dialog.getByText(/lewat rekening Anda/)).toBeVisible();
    expect(
      dialog.getByRole("switch", { name: "Dana sudah dikembalikan ke pembeli" })
    ).toBeVisible();
  });

  it("keeps the seller's refund question for an unprotected gateway order", async () => {
    const dialog = await cancel({ buyer_protected: false, ...PAID("midtrans") });
    expect(
      dialog.getByRole("switch", { name: "Dana sudah dikembalikan ke pembeli" })
    ).toBeVisible();
    await waitFor(() => expect(dialog.getByText(/lewat rekening Anda/)).toBeVisible());
  });
});

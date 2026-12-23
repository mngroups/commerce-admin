import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BOOKABLE, ORDER } from "@/test-utils/fixtures/order";
import { renderShop } from "@/test-utils/render-shop";
import type { Order } from "../../schema";

const actions = { getOrderAction: vi.fn() };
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

  it("shows why a refund failed", async () => {
    await open({
      buyer_protected: true,
      refund: {
        status: "failed",
        amount: 235500,
        failure: "saldo kurang",
        updated_at: "2026-12-14T00:00:00Z",
      },
    });
    expect(panel().getByText("Dana gagal dikembalikan")).toBeVisible();
    expect(panel().getByText("Alasan: saldo kurang")).toBeVisible();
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

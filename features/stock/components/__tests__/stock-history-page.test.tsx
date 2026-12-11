import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderShop } from "@/test-utils/render-shop";

const listMovementsAction = vi.fn();
vi.mock("@/features/products/actions/products.actions", () => ({ listMovementsAction }));
const listChannelsAction = vi.fn();
vi.mock("@/features/shop/actions/shop.actions", () => ({ listChannelsAction }));

const { StockHistoryPage } = await import("../stock-history-page");

const move = (over: object) => ({
  id: "mv1",
  variant_id: "v1",
  type: "sale",
  qty: 1,
  channel_id: "ch1",
  ref_type: "order",
  ref_id: "o1",
  actor: "sistem",
  note: "",
  created_at: "2026-12-10T02:00:00Z",
  ...over,
});

describe("StockHistoryPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, "", "/stok");
    listChannelsAction.mockResolvedValue([
      { id: "ch1", type: "own_store", name: "Toko", status: "active", stock_buffer: 0 },
    ]);
    listMovementsAction.mockResolvedValue({
      items: [
        move({}),
        move({
          id: "mv2",
          type: "adjust",
          qty: -2,
          channel_id: null,
          actor: "budi",
          note: "rusak",
        }),
        move({ id: "mv3", type: "receive", qty: 1500, channel_id: null }),
      ],
      total: 3,
    });
  });

  it("shows signed quantities, type labels and channels", async () => {
    renderShop(<StockHistoryPage />);
    const sale = (await screen.findByText("Terjual")).closest("tr") as HTMLElement;
    expect(within(sale).getByText("−1")).toBeInTheDocument();
    expect(within(sale).getByText("Toko sendiri")).toBeInTheDocument();
    const fix = screen.getByText("Koreksi").closest("tr") as HTMLElement;
    expect(within(fix).getByText("−2")).toBeInTheDocument();
    expect(within(fix).getByText("rusak")).toBeInTheDocument();
    expect(within(fix).getByText("—")).toBeInTheDocument();
    const received = screen.getByText("Masuk").closest("tr") as HTMLElement;
    expect(within(received).getByText("+1.500")).toBeInTheDocument();
    expect(listMovementsAction).toHaveBeenCalledWith({ page: 1, page_size: 20 });
  });

  it("filters to one variant from the URL and can show all again", async () => {
    window.history.replaceState(null, "", "/stok?variant_id=v1");
    renderShop(<StockHistoryPage />);
    await waitFor(() =>
      expect(listMovementsAction).toHaveBeenCalledWith({ page: 1, page_size: 20, variant_id: "v1" })
    );
    await userEvent.click(await screen.findByRole("button", { name: "Tampilkan semua varian" }));
    await waitFor(() => expect(window.location.search).toBe(""));
  });

  it("says so when there is no movement yet", async () => {
    listMovementsAction.mockResolvedValue({ items: [], total: 0 });
    renderShop(<StockHistoryPage />);
    expect(await screen.findByText("Belum ada pergerakan stok")).toBeInTheDocument();
  });

  it("retries after a failure", async () => {
    listMovementsAction.mockRejectedValueOnce(new Error("x"));
    renderShop(<StockHistoryPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByText("Terjual")).toBeInTheDocument();
  });
});

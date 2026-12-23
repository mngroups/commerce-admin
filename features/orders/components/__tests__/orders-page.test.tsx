import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderShop } from "@/test-utils/render-shop";

import type { OrderListItem } from "../../schema";

const listOrdersAction = vi.fn();
vi.mock("../../actions/orders.actions", () => ({ listOrdersAction }));
const listChannelsAction = vi.fn();
vi.mock("@/features/shop/actions/shop.actions", () => ({ listChannelsAction }));
let mobile = false;
vi.mock("@mono/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mono/hooks")>()),
  useIsMobile: () => mobile,
}));

const getDashboardAction = vi.fn();
vi.mock("@/features/dashboard/actions/dashboard.actions", () => ({ getDashboardAction }));

let channelFilter = true;
vi.mock("@/lib/feature-flags/client", () => ({ useFeatureFlag: () => channelFilter }));

const { OrdersPage } = await import("../orders-page");

const ITEM: OrderListItem = {
  id: "o1",
  number: "INV/261210/0001",
  status: "paid",
  channel: { id: "ch1", type: "own_store", name: "Toko" },
  buyer_name: "Budi Santoso",
  total: 235500,
  payment_method: "manual_transfer",
  created_at: "2026-12-10T02:00:00Z",
};

describe("OrdersPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mobile = false;
    channelFilter = true;
    window.history.replaceState(null, "", "/pesanan");
    // The tab count asks for one awaiting order and reads the total.
    listOrdersAction.mockImplementation(async (p: { page_size: number }) =>
      p.page_size === 1 ? { items: [], total: 2 } : { items: [ITEM], total: 1 }
    );
    listChannelsAction.mockResolvedValue([
      { id: "ch1", type: "own_store", name: "Toko", status: "active" },
      { id: "ch2", type: "shopee", name: "Shopee", status: "active" },
    ]);
  });

  it("lists orders with total, status, channel and a detail button", async () => {
    renderShop(<OrdersPage />);
    const row = (await screen.findByText("INV/261210/0001")).closest("tr") as HTMLElement;
    expect(within(row).getByText("Budi Santoso")).toBeInTheDocument();
    expect(within(row).getByText("Rp 235.500")).toBeInTheDocument();
    expect(within(row).getByText("Dibayar")).toBeInTheDocument();
    expect(within(row).getByText("Toko sendiri")).toBeInTheDocument();
    expect(within(row).getByRole("link", { name: "Lihat detail INV/261210/0001" })).toHaveAttribute(
      "href",
      "/pesanan/o1"
    );
    expect(listOrdersAction).toHaveBeenCalledWith({ page: 1, page_size: 20 });
  });

  it("filters by status tab through the URL and refetches", async () => {
    renderShop(<OrdersPage />);
    await screen.findByText("INV/261210/0001");
    const tabs = screen.getByRole("tablist", { name: "Status pesanan" });
    expect(
      within(tabs)
        .getAllByRole("tab")
        .map((t) => t.textContent)
    ).toEqual([
      "Semua",
      "Perlu dikonfirmasi (2)",
      "Menunggu pembayaran",
      "Dibayar",
      "Diproses",
      "Dikirim",
      "Selesai",
      "Dikembalikan ke toko",
      "Sudah kembali",
      "Dibatalkan",
      "Kedaluwarsa",
    ]);
    await userEvent.click(within(tabs).getByRole("tab", { name: "Dibayar" }));
    await waitFor(() => expect(window.location.search).toBe("?status=paid"));
    await waitFor(() =>
      expect(listOrdersAction).toHaveBeenLastCalledWith({ page: 1, page_size: 20, status: "paid" })
    );
    await userEvent.click(within(tabs).getByRole("tab", { name: "Semua" }));
    await waitFor(() => expect(window.location.search).toBe(""));
  });

  it("reads the status from the URL (dashboard tiles link here)", async () => {
    window.history.replaceState(null, "", "/pesanan?status=pending_payment&page=2");
    renderShop(<OrdersPage />);
    await screen.findByText("INV/261210/0001");
    expect(listOrdersAction).toHaveBeenCalledWith({
      page: 2,
      page_size: 20,
      status: "pending_payment",
    });
    expect(screen.getByRole("tab", { name: "Menunggu pembayaran" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
  });

  it("filters by channel", async () => {
    renderShop(<OrdersPage />);
    await screen.findByText("INV/261210/0001");
    await userEvent.click(await screen.findByRole("combobox", { name: /channel/i }));
    await userEvent.click(await screen.findByRole("option", { name: "Shopee" }));
    await waitFor(() =>
      expect(listOrdersAction).toHaveBeenLastCalledWith({
        page: 1,
        page_size: 20,
        channel_id: "ch2",
      })
    );
  });

  it("hides the channel filter while orderChannelFilter is off", async () => {
    channelFilter = false;
    renderShop(<OrdersPage />);
    await screen.findByText("INV/261210/0001");
    expect(screen.queryByRole("combobox", { name: /channel/i })).not.toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Cari nomor pesanan/)).toBeInTheDocument();
  });

  it("keeps the channel filter when the URL already filters by one, flag or not", async () => {
    channelFilter = false;
    window.history.replaceState(null, "", "/pesanan?channel_id=ch1");
    renderShop(<OrdersPage />);
    expect(await screen.findByRole("combobox", { name: /channel/i })).toBeInTheDocument();
  });

  it("shows the empty state", async () => {
    listOrdersAction.mockResolvedValue({ items: [], total: 0 });
    renderShop(<OrdersPage />);
    expect(await screen.findByText("Belum ada pesanan")).toBeInTheDocument();
  });

  it("offers to clear filters when nothing matches", async () => {
    window.history.replaceState(null, "", "/pesanan?status=paid");
    listOrdersAction.mockResolvedValue({ items: [], total: 0 });
    renderShop(<OrdersPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Hapus filter" }));
    await waitFor(() => expect(window.location.search).toBe(""));
  });

  it("shows an error with a retry", async () => {
    let failed = false;
    listOrdersAction.mockImplementation(async (p: { page_size: number }) => {
      if (p.page_size === 1) return { items: [], total: 0 };
      if (!failed) {
        failed = true;
        throw new Error("down");
      }
      return { items: [ITEM], total: 1 };
    });
    renderShop(<OrdersPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByText("INV/261210/0001")).toBeInTheDocument();
  });

  it("uses cards with a detail button on mobile", async () => {
    mobile = true;
    renderShop(<OrdersPage />);
    expect(
      await screen.findByRole("link", { name: "Lihat detail INV/261210/0001" })
    ).toHaveAttribute("href", "/pesanan/o1");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("puts Perlu dikonfirmasi first among the tabs, with its count", async () => {
    renderShop(<OrdersPage />);
    await screen.findByRole("tab", { name: "Perlu dikonfirmasi (2)" });
    const tabs = screen.getByRole("tablist", { name: "Status pesanan" });
    const names = within(tabs)
      .getAllByRole("tab")
      .map((t) => t.textContent);
    expect(names.slice(0, 2)).toEqual(["Semua", "Perlu dikonfirmasi (2)"]);
  });

  it("counts the awaiting orders with a one-row list, not the dashboard", async () => {
    renderShop(<OrdersPage />);
    await screen.findByRole("tab", { name: "Perlu dikonfirmasi (2)" });
    expect(listOrdersAction).toHaveBeenCalledWith({
      page: 1,
      page_size: 1,
      status: "awaiting_confirmation",
    });
    expect(getDashboardAction).not.toHaveBeenCalled();
  });

  it("marks a COD order in the list", async () => {
    listOrdersAction.mockResolvedValue({
      items: [{ ...ITEM, status: "awaiting_confirmation", payment_method: "cod" }],
      total: 1,
    });
    renderShop(<OrdersPage />);
    const row = (await screen.findByText("INV/261210/0001")).closest("tr") as HTMLElement;
    expect(within(row).getByText("COD")).toBeInTheDocument();
  });
});

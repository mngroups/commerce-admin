import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

import type { StockLevelRow } from "../../schema";

const listStockLevelsAction = vi.fn();
vi.mock("../../actions/stock.actions", () => ({ listStockLevelsAction }));
const adjustStockAction = vi.fn();
vi.mock("@/features/products/actions/products.actions", () => ({ adjustStockAction }));
let mobile = false;
vi.mock("@mono/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mono/hooks")>()),
  useIsMobile: () => mobile,
}));

const { StockPage } = await import("../stock-page");

const user = userEvent.setup({ pointerEventsCheck: 0 });

const row = (over: Partial<StockLevelRow> = {}): StockLevelRow => ({
  variant_id: "v1",
  product_id: "p1",
  product_name: "Kaos Polos",
  product_status: "active",
  sku: "kaos-l-hitam",
  options: { Warna: "Hitam", Ukuran: "L" },
  track_stock: true,
  on_hand: 1500,
  reserved: 2,
  available: 1498,
  cover_s3_key: "k.png",
  cover_url: "https://cdn.test/k.png",
  ...over,
});

const rows = [
  row({
    variant_id: "v0",
    sku: "kaos-s",
    options: { Ukuran: "S" },
    on_hand: 0,
    reserved: 0,
    available: 0,
  }),
  row({
    variant_id: "v2",
    sku: "topi-m",
    product_name: "Topi",
    product_status: "draft",
    options: {},
    on_hand: 4,
    reserved: 1,
    available: 3,
    cover_url: null,
  }),
  row(),
  row({
    variant_id: "v3",
    sku: "tas-u",
    product_name: "Tas",
    track_stock: false,
    on_hand: 0,
    reserved: 0,
    available: 0,
  }),
];

const rowOf = async (sku: string) => (await screen.findByText(sku)).closest("tr") as HTMLElement;

describe("StockPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mobile = false;
    window.history.replaceState(null, "", "/stok");
    listStockLevelsAction.mockResolvedValue({ items: rows, total: 4 });
  });

  it("lists every variant with its stock numbers and actions", async () => {
    renderShop(<StockPage />);
    const r = await rowOf("kaos-l-hitam");
    expect(within(r).getByText("Kaos Polos")).toBeInTheDocument();
    expect(within(r).getByText("Warna: Hitam · Ukuran: L")).toBeInTheDocument();
    expect(within(r).getByText("1.498")).toBeInTheDocument();
    expect(within(r).getByText("fisik 1.500")).toBeInTheDocument();
    expect(within(r).getByRole("link", { name: "Riwayat stok kaos-l-hitam" })).toHaveAttribute(
      "href",
      "/riwayat-stok?variant_id=v1"
    );
    expect(listStockLevelsAction).toHaveBeenCalledWith({ page: 1, page_size: 20 });
  });

  it("flags out-of-stock, low, draft and untracked rows", async () => {
    renderShop(<StockPage />);
    expect(within(await rowOf("kaos-s")).getByText("Habis")).toBeInTheDocument();
    const low = await rowOf("topi-m");
    expect(within(low).getByText("Menipis")).toBeInTheDocument();
    expect(within(low).getByText("Draf")).toBeInTheDocument();
    expect(within(low).getByText("Standar")).toBeInTheDocument();
    const untracked = await rowOf("tas-u");
    expect(within(untracked).getByText("Tidak dilacak")).toBeInTheDocument();
    expect(within(untracked).queryByRole("button", { name: /Atur stok/ })).toBeNull();
  });

  it("opens the adjust modal for a row and refreshes after saving", async () => {
    adjustStockAction.mockResolvedValue(
      ok({ variant_id: "v1", on_hand: 1510, reserved: 2, available: 1508 })
    );
    renderShop(<StockPage />);
    await user.click(
      within(await rowOf("kaos-l-hitam")).getByRole("button", { name: "Atur stok kaos-l-hitam" })
    );
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/kaos-l-hitam · fisik 1\.500/)).toBeInTheDocument();
    await user.type(within(dialog).getByRole("textbox", { name: "Jumlah" }), "10");
    await user.click(within(dialog).getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(adjustStockAction).toHaveBeenCalledWith({
        variant_id: "v1",
        type: "receive",
        qty: 10,
      })
    );
    await waitFor(() => expect(listStockLevelsAction).toHaveBeenCalledTimes(2));
  });

  it("reads the filter and search from the URL", async () => {
    window.history.replaceState(null, "", "/stok?filter=low&search=kaos&page=2");
    renderShop(<StockPage />);
    await waitFor(() =>
      expect(listStockLevelsAction).toHaveBeenCalledWith({
        page: 2,
        page_size: 20,
        filter: "low",
        search: "kaos",
      })
    );
  });

  it("ignores an unknown filter", async () => {
    window.history.replaceState(null, "", "/stok?filter=bogus");
    renderShop(<StockPage />);
    await waitFor(() =>
      expect(listStockLevelsAction).toHaveBeenCalledWith({ page: 1, page_size: 20 })
    );
  });

  it("says when nothing is low", async () => {
    window.history.replaceState(null, "", "/stok?filter=low");
    listStockLevelsAction.mockResolvedValue({ items: [], total: 0 });
    renderShop(<StockPage />);
    expect(await screen.findByText("Tidak ada stok yang menipis")).toBeInTheDocument();
  });

  it("says when nothing is out of stock", async () => {
    window.history.replaceState(null, "", "/stok?filter=out");
    listStockLevelsAction.mockResolvedValue({ items: [], total: 0 });
    renderShop(<StockPage />);
    expect(await screen.findByText("Tidak ada stok yang habis")).toBeInTheDocument();
  });

  it("offers to clear a search that matches nothing", async () => {
    window.history.replaceState(null, "", "/stok?search=zzz");
    listStockLevelsAction.mockResolvedValue({ items: [], total: 0 });
    renderShop(<StockPage />);
    await user.click(await screen.findByRole("button", { name: "Hapus filter" }));
    expect(window.location.search).toBe("");
  });

  it("steps back to the last page when its page ran empty", async () => {
    window.history.replaceState(null, "", "/stok?filter=out&page=3");
    listStockLevelsAction.mockImplementation(async (p: { page: number }) =>
      p.page === 3 ? { items: [], total: 25 } : { items: rows, total: 25 }
    );
    renderShop(<StockPage />);
    await waitFor(() => expect(window.location.search).toBe("?filter=out&page=2"));
  });

  it("drops the page when nothing is left at all", async () => {
    window.history.replaceState(null, "", "/stok?filter=out&page=2");
    listStockLevelsAction.mockResolvedValue({ items: [], total: 0 });
    renderShop(<StockPage />);
    await waitFor(() => expect(window.location.search).toBe("?filter=out"));
  });

  it("finds Monexa when the seller searches for it", async () => {
    window.history.replaceState(null, "", "/stok?search=monexa");
    listStockLevelsAction.mockResolvedValue({ items: [], total: 0 });
    renderShop(<StockPage />);
    expect(await screen.findByText(/di balik layar/)).toBeInTheDocument();
  });

  it("says when the shop has no products", async () => {
    listStockLevelsAction.mockResolvedValue({ items: [], total: 0 });
    renderShop(<StockPage />);
    expect(await screen.findByText("Belum ada produk")).toBeInTheDocument();
  });

  it("retries after an error", async () => {
    listStockLevelsAction.mockRejectedValueOnce(new Error("x"));
    renderShop(<StockPage />);
    await user.click(await screen.findByRole("button", { name: /coba lagi/i }));
    await waitFor(() => expect(listStockLevelsAction).toHaveBeenCalledTimes(2));
  });

  it("shows cards on mobile with both actions", async () => {
    mobile = true;
    renderShop(<StockPage />);
    const card = (await screen.findByText("kaos-l-hitam")).closest("article") as HTMLElement;
    expect(
      within(card).getByRole("button", { name: "Atur stok kaos-l-hitam" })
    ).toBeInTheDocument();
    expect(
      within(card).getByRole("link", { name: "Riwayat stok kaos-l-hitam" })
    ).toBeInTheDocument();
    const untracked = (await screen.findByText("tas-u")).closest("article") as HTMLElement;
    expect(within(untracked).getByText("Tidak dilacak")).toBeInTheDocument();
  });
});

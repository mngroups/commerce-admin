import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SHOP_PLAN } from "@/test-utils/fixtures/plan";
import { renderShop } from "@/test-utils/render-shop";

import type { ProductListItem } from "../../schema";

const listProductsAction = vi.fn();
vi.mock("../../actions/products.actions", () => ({ listProductsAction }));
const listCategoriesAction = vi.fn();
vi.mock("@/features/categories/actions/categories.actions", () => ({ listCategoriesAction }));
const getShopPlanAction = vi.fn();
vi.mock("@/features/plan/actions/plan.actions", () => ({ getShopPlanAction }));
let mobile = false;
vi.mock("@mono/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mono/hooks")>()),
  useIsMobile: () => mobile,
}));

const { ProductsPage } = await import("../products-page");

const item = (over: Partial<ProductListItem> = {}): ProductListItem => ({
  id: "p1",
  slug: "kaos",
  name: "Kaos Polos",
  status: "active",
  category_id: "c1",
  platform_category_id: null,
  variant_count: 3,
  price_min: 50000,
  price_max: 75000,
  stock_total: 1500,
  cover_s3_key: "uploads/kaos.png",
  cover_url: "https://cdn.test/uploads/kaos.png",
  updated_at: "2026-12-10T02:00:00Z",
  ...over,
});

describe("ProductsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mobile = false;
    window.history.replaceState(null, "", "/produk");
    listProductsAction.mockResolvedValue({ items: [item()], total: 1 });
    getShopPlanAction.mockResolvedValue(SHOP_PLAN);
    listCategoriesAction.mockResolvedValue([
      { id: "c1", slug: "atasan", name: "Atasan", position: 0 },
    ]);
  });

  it("lists products with a price range, stock and a detail button", async () => {
    renderShop(<ProductsPage />);
    const row = (await screen.findByText("Kaos Polos")).closest("tr") as HTMLElement;
    expect(within(row).getByText("Rp 50.000 – Rp 75.000")).toBeInTheDocument();
    expect(within(row).getByText("Aktif")).toBeInTheDocument();
    expect(within(row).getByText("1.500")).toBeInTheDocument();
    // The photo is decoration next to the name: the name already labels the row.
    expect(row.querySelector("img")).toHaveAttribute("src", "https://cdn.test/uploads/kaos.png");
    expect(within(row).getByRole("link", { name: "Lihat detail Kaos Polos" })).toHaveAttribute(
      "href",
      "/produk/p1"
    );
    expect(listProductsAction).toHaveBeenCalledWith({ page: 1, page_size: 20 });
  });

  it("shows a placeholder for a product without photos", async () => {
    listProductsAction.mockResolvedValue({
      items: [item({ cover_s3_key: null, cover_url: null })],
      total: 1,
    });
    renderShop(<ProductsPage />);
    const row = (await screen.findByText("Kaos Polos")).closest("tr") as HTMLElement;
    expect(row.querySelector("img")).toBeNull();
    expect(within(row).getByTestId("product-thumb-empty")).toBeInTheDocument();
  });

  it("shows one price when every variant costs the same", async () => {
    listProductsAction.mockResolvedValue({ items: [item({ price_max: 50000 })], total: 1 });
    renderShop(<ProductsPage />);
    expect(await screen.findByText("Rp 50.000")).toBeInTheDocument();
  });

  it("filters by status and category through the URL", async () => {
    renderShop(<ProductsPage />);
    await screen.findByText("Kaos Polos");
    await userEvent.click(screen.getByRole("combobox", { name: /status/i }));
    await userEvent.click(await screen.findByRole("option", { name: "Draf" }));
    await waitFor(() => expect(window.location.search).toContain("status=draft"));
    await userEvent.click(screen.getByRole("combobox", { name: /kategori/i }));
    await userEvent.click(await screen.findByRole("option", { name: "Atasan" }));
    await waitFor(() =>
      expect(listProductsAction).toHaveBeenLastCalledWith({
        page: 1,
        page_size: 20,
        status: "draft",
        category_id: "c1",
      })
    );
  });

  it("reads filters from the URL and ignores an unknown status", async () => {
    window.history.replaceState(null, "", "/produk?status=bogus&search=kaos&page=2");
    renderShop(<ProductsPage />);
    await waitFor(() =>
      expect(listProductsAction).toHaveBeenCalledWith({ page: 2, page_size: 20, search: "kaos" })
    );
  });

  it("renders phone cards that wrap a long name", async () => {
    mobile = true;
    const long = "Kaos ".repeat(30).trim();
    listProductsAction.mockResolvedValue({ items: [item({ name: long })], total: 1 });
    renderShop(<ProductsPage />);
    const name = await screen.findByText(long);
    expect(name.className).toMatch(/break-words/);
    expect(name.className).toMatch(/min-w-0/);
    expect(screen.getByText("3 varian · stok 1.500")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: `Lihat detail ${long}` })).toBeInTheDocument();
  });

  it("offers to create the first product", async () => {
    listProductsAction.mockResolvedValue({ items: [], total: 0 });
    renderShop(<ProductsPage />);
    expect(await screen.findByText("Belum ada produk")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Produk baru/ })[0]).toHaveAttribute(
      "href",
      "/produk/baru"
    );
  });

  it("clears filters that match nothing", async () => {
    window.history.replaceState(null, "", "/produk?search=zzz");
    listProductsAction.mockResolvedValue({ items: [], total: 0 });
    renderShop(<ProductsPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Hapus filter" }));
    await waitFor(() => expect(window.location.search).toBe(""));
  });

  it("shows a skeleton, then retries after a failure", async () => {
    listProductsAction.mockRejectedValueOnce(new Error("x"));
    renderShop(<ProductsPage />);
    expect(screen.getByTestId("product-list-skeleton")).toBeInTheDocument();
    await userEvent.click(await screen.findByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByText("Kaos Polos")).toBeInTheDocument();
  });

  it("hides product creation without the permission", async () => {
    listProductsAction.mockResolvedValue({ items: [], total: 0 });
    renderShop(<ProductsPage />, { permissions: [] });
    await screen.findByText("Belum ada produk");
    expect(screen.queryByRole("link", { name: /Produk baru/ })).not.toBeInTheDocument();
  });

  it("locks product creation at the plan's limit and names the plan that lifts it", async () => {
    getShopPlanAction.mockResolvedValue({ ...SHOP_PLAN, usage: { products: 100 } });
    renderShop(<ProductsPage />);
    const button = await screen.findByRole("button", { name: /Produk baru/ });
    expect(button).toBeDisabled();
    expect(screen.queryByRole("link", { name: /Produk baru/ })).not.toBeInTheDocument();
    expect(
      screen.getByText(
        "Batas 100 produk paket Omza Mulai sudah tercapai. Tersedia di paket Omza Tumbuh."
      )
    ).toBeInTheDocument();
  });
});

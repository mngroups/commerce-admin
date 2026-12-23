import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRouter } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

const actions = {
  getProductAction: vi.fn(),
  archiveProductAction: vi.fn(),
  updateProductAction: vi.fn(),
  replaceVariantsAction: vi.fn(),
};
vi.mock("../../actions/products.actions", () => actions);
vi.mock("@/features/categories/actions/categories.actions", () => ({
  listCategoriesAction: vi.fn(async () => []),
}));

const { ProductDetailPage } = await import("../product-detail-page");

const PRODUCT = {
  id: "p1",
  slug: "kaos",
  name: "Kaos Polos",
  description: "",
  category_id: null,
  status: "active" as const,
  variants: [
    {
      id: "v1",
      sku: "KAOS",
      options: {},
      price: 75000,
      compare_at_price: null,
      weight_grams: 200,
      track_stock: true,
      on_hand: 3,
      reserved: 0,
    },
  ],
  media: [],
  faq: [],
  created_at: "2026-12-10T00:00:00Z",
  updated_at: "2026-12-10T00:00:00Z",
};

describe("ProductDetailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.getProductAction.mockResolvedValue(PRODUCT);
  });

  it("loads the product into the form", async () => {
    renderShop(<ProductDetailPage id="p1" />);
    expect(screen.getByTestId("product-detail-skeleton")).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Kaos Polos" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Nama produk" })).toHaveValue("Kaos Polos");
    expect(actions.getProductAction).toHaveBeenCalledWith("p1");
  });

  it("lists each variant once, with its stock in the form", async () => {
    renderShop(<ProductDetailPage id="p1" />);
    await screen.findByRole("heading", { name: "Kaos Polos" });
    expect(screen.queryByRole("heading", { name: "Stok" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Atur stok KAOS" })).toHaveLength(1);
  });

  it("archives after confirmation and returns to the list", async () => {
    actions.archiveProductAction.mockResolvedValue(ok(null));
    renderShop(<ProductDetailPage id="p1" />);
    await userEvent.click(await screen.findByRole("button", { name: "Arsipkan" }));
    expect(await screen.findByText(/tidak tampil lagi di toko/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Arsipkan produk" }));
    await waitFor(() => expect(actions.archiveProductAction).toHaveBeenCalledWith("p1"));
    await waitFor(() => expect(useRouter().push).toHaveBeenCalledWith("/produk"));
    expect(await screen.findByText("Produk diarsipkan")).toBeInTheDocument();
  });

  it("hides archiving for an archived product", async () => {
    actions.getProductAction.mockResolvedValue({ ...PRODUCT, status: "archived" });
    renderShop(<ProductDetailPage id="p1" />);
    await screen.findByRole("heading", { name: "Kaos Polos" });
    expect(screen.queryByRole("button", { name: "Arsipkan" })).not.toBeInTheDocument();
    expect(screen.getByText("Diarsipkan")).toBeInTheDocument();
  });

  it("offers a retry when loading fails", async () => {
    actions.getProductAction.mockRejectedValueOnce(new Error("x"));
    renderShop(<ProductDetailPage id="p1" />);
    await userEvent.click(await screen.findByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByRole("heading", { name: "Kaos Polos" })).toBeInTheDocument();
  });
});

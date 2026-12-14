import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderShop } from "@/test-utils/render-shop";

const products = { listProductsAction: vi.fn(), getProductAction: vi.fn() };
vi.mock("@/features/products/actions/products.actions", () => products);
const categories = { listCategoriesAction: vi.fn() };
vi.mock("@/features/categories/actions/categories.actions", () => categories);

const { ProductPicker } = await import("../product-picker");
const { CategoryPicker } = await import("../category-picker");

const user = userEvent.setup();
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const item = (n: number) => ({ id: id(n), name: `Produk ${n}` });

describe("ProductPicker", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    products.listProductsAction.mockResolvedValue({
      items: Array.from({ length: 14 }, (_, i) => item(i + 1)),
      total: 14,
    });
    products.getProductAction.mockImplementation(async (pid: string) => {
      if (pid === id(99)) throw new Error("Produk tidak ditemukan");
      return { ...item(Number(pid.slice(-2))), id: pid };
    });
  });

  it("picks products in the modal", async () => {
    const onChange = vi.fn();
    renderShop(<ProductPicker value={[id(1)]} onChange={onChange} />);
    expect(await screen.findByText("Produk 1")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Pilih produk" }));
    await user.click(await screen.findByRole("checkbox", { name: "Produk 2" }));
    await user.click(screen.getByRole("button", { name: "Pakai" }));
    expect(onChange).toHaveBeenCalledWith([id(1), id(2)]);
  });

  it("caps the pick at 12", async () => {
    const twelve = Array.from({ length: 12 }, (_, i) => id(i + 1));
    renderShop(<ProductPicker value={twelve} onChange={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Pilih produk" }));
    expect(await screen.findByRole("checkbox", { name: "Produk 13" })).toBeDisabled();
    expect(screen.getByText("Maksimal 12 produk")).toBeInTheDocument();
  });

  it("searches by name", async () => {
    renderShop(<ProductPicker value={[]} onChange={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Pilih produk" }));
    await user.type(await screen.findByLabelText("Cari produk"), "kopi{Enter}");
    await waitFor(() =>
      expect(products.listProductsAction).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: "kopi", status: "active" })
      )
    );
  });

  it("flags a product that no longer exists", async () => {
    const onChange = vi.fn();
    renderShop(<ProductPicker value={[id(1), id(99)]} onChange={onChange} />);
    expect(await screen.findByText("Tidak ditemukan")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Hapus Tidak ditemukan" }));
    expect(onChange).toHaveBeenCalledWith([id(1)]);
  });
});

describe("CategoryPicker", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    categories.listCategoriesAction.mockResolvedValue([
      { id: id(1), slug: "kopi", name: "Kopi", position: 0 },
      { id: id(2), slug: "teh", name: "Teh", position: 1 },
    ]);
  });

  it("toggles categories and flags missing ones", async () => {
    const onChange = vi.fn();
    renderShop(<CategoryPicker value={[id(1), id(9)]} onChange={onChange} />);
    await user.click(await screen.findByRole("checkbox", { name: "Teh" }));
    expect(onChange).toHaveBeenLastCalledWith([id(1), id(9), id(2)]);
    await user.click(screen.getByRole("checkbox", { name: "Kopi" }));
    expect(onChange).toHaveBeenLastCalledWith([id(9)]);
    await user.click(screen.getByRole("button", { name: "Hapus Tidak ditemukan" }));
    expect(onChange).toHaveBeenLastCalledWith([id(1)]);
  });
});

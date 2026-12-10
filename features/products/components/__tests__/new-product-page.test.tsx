import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderShop } from "@/test-utils/render-shop";

vi.mock("../../actions/products.actions", () => ({}));
vi.mock("@/features/categories/actions/categories.actions", () => ({
  listCategoriesAction: vi.fn(async () => []),
}));

const { NewProductPage } = await import("../new-product-page");

describe("NewProductPage", () => {
  it("shows an empty product form", () => {
    renderShop(<NewProductPage />);
    expect(screen.getByRole("heading", { name: "Produk baru" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Nama produk" })).toHaveValue("");
  });
});

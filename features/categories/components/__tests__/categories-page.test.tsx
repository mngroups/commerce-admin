import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fail, ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

const actions = {
  listCategoriesAction: vi.fn(),
  createCategoryAction: vi.fn(),
  updateCategoryAction: vi.fn(),
  deleteCategoryAction: vi.fn(),
};
vi.mock("../../actions/categories.actions", () => actions);

const { CategoriesPage } = await import("../categories-page");

const user = userEvent.setup({ pointerEventsCheck: 0 });
const CATS = [
  { id: "c2", slug: "bawahan", name: "Bawahan", position: 2 },
  { id: "c1", slug: "atasan", name: "Atasan", position: 1 },
];

describe("CategoriesPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.listCategoriesAction.mockResolvedValue(CATS);
  });

  it("lists categories by position", async () => {
    renderShop(<CategoriesPage />);
    await screen.findByText("Atasan");
    const names = screen.getAllByTestId("category-name").map((el) => el.textContent);
    expect(names).toEqual(["Atasan", "Bawahan"]);
  });

  it("creates a category", async () => {
    actions.createCategoryAction.mockResolvedValue(
      ok({ id: "c3", slug: "aksesoris", name: "Aksesoris", position: 3 })
    );
    renderShop(<CategoriesPage />);
    await user.click(await screen.findByRole("button", { name: "Kategori baru" }));
    const dialog = within(await screen.findByRole("dialog"));
    await user.type(dialog.getByRole("textbox", { name: "Nama kategori" }), "Aksesoris");
    // Prefilled with the next free position.
    expect(dialog.getByRole("textbox", { name: "Urutan" })).toHaveValue("3");
    await user.click(dialog.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.createCategoryAction).toHaveBeenCalledWith({ name: "Aksesoris", position: 3 })
    );
    expect(await screen.findByText("Kategori disimpan")).toBeInTheDocument();
  });

  it("edits a category with its current values", async () => {
    actions.updateCategoryAction.mockResolvedValue(ok(CATS[1]));
    renderShop(<CategoriesPage />);
    await user.click(await screen.findByRole("button", { name: "Ubah Atasan" }));
    const dialog = within(await screen.findByRole("dialog"));
    const name = dialog.getByRole("textbox", { name: "Nama kategori" });
    expect(name).toHaveValue("Atasan");
    await user.clear(name);
    await user.type(name, "Atasan Pria");
    await user.click(dialog.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.updateCategoryAction).toHaveBeenCalledWith("c1", {
        name: "Atasan Pria",
        position: 1,
      })
    );
  });

  it("deletes after confirmation and toasts a refusal as-is", async () => {
    actions.deleteCategoryAction.mockResolvedValue(fail("Kategori masih dipakai produk", 409));
    renderShop(<CategoriesPage />);
    await user.click(await screen.findByRole("button", { name: "Hapus Bawahan" }));
    await user.click(await screen.findByRole("button", { name: "Hapus kategori" }));
    await waitFor(() => expect(actions.deleteCategoryAction).toHaveBeenCalledWith("c2"));
    expect(await screen.findByText("Kategori masih dipakai produk")).toBeInTheDocument();
  });

  it("says so when there is none yet", async () => {
    actions.listCategoriesAction.mockResolvedValue([]);
    renderShop(<CategoriesPage />);
    expect(await screen.findByText("Belum ada kategori")).toBeInTheDocument();
  });
});

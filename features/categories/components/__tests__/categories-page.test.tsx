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
    // No position field: a new category goes after the last one.
    expect(dialog.queryByRole("textbox", { name: "Urutan" })).not.toBeInTheDocument();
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
      expect(actions.updateCategoryAction).toHaveBeenCalledWith("c1", { name: "Atasan Pria" })
    );
  });

  it("lists equal positions by name", async () => {
    actions.listCategoriesAction.mockResolvedValue([
      { id: "c3", slug: "salad", name: "Salad", position: 3 },
      { id: "c4", slug: "paket", name: "Paket", position: 3 },
    ]);
    renderShop(<CategoriesPage />);
    await screen.findByText("Paket");
    const names = screen.getAllByTestId("category-name").map((el) => el.textContent);
    expect(names).toEqual(["Paket", "Salad"]);
  });

  it("reorders by keyboard, renumbers from 0 and saves only what moved", async () => {
    // A tiny server: the refetch after saving returns what was saved.
    const saved = [
      { id: "c1", slug: "buah", name: "Buah", position: 0 },
      { id: "c2", slug: "jus", name: "Jus", position: 2 },
      { id: "c3", slug: "paket", name: "Paket", position: 3 },
      { id: "c4", slug: "salad", name: "Salad", position: 3 },
    ];
    actions.listCategoriesAction.mockImplementation(async () => saved.map((c) => ({ ...c })));
    actions.updateCategoryAction.mockImplementation(
      async (id: string, body: { name: string; position: number }) => {
        const row = saved.find((c) => c.id === id);
        if (row) row.position = body.position;
        return ok(row);
      }
    );
    renderShop(<CategoriesPage />);
    const handle = await screen.findByRole("button", { name: "Geser Salad" });
    handle.focus();
    // Pick up, move up, drop. jsdom has no layout, so every row sits at 0,0 and the move lands
    // on the first row.
    await user.keyboard("[Space]");
    await user.keyboard("[ArrowUp]");
    await user.keyboard("[Space]");
    // Salad 0, Buah 1, Jus 2, Paket 3: Jus and Paket keep their numbers.
    await waitFor(() => expect(actions.updateCategoryAction).toHaveBeenCalledTimes(2));
    expect(actions.updateCategoryAction.mock.calls).toEqual([
      ["c4", { name: "Salad", position: 0 }],
      ["c1", { name: "Buah", position: 1 }],
    ]);
    await waitFor(() =>
      expect(screen.getAllByTestId("category-name").map((el) => el.textContent)).toEqual([
        "Salad",
        "Buah",
        "Jus",
        "Paket",
      ])
    );
  });

  it("toasts a refused reorder", async () => {
    actions.updateCategoryAction.mockResolvedValue(fail("Gagal menyimpan", 500));
    renderShop(<CategoriesPage />);
    const handle = await screen.findByRole("button", { name: "Geser Bawahan" });
    handle.focus();
    await user.keyboard("[Space]");
    await user.keyboard("[ArrowUp]");
    await user.keyboard("[Space]");
    expect(await screen.findByText("Gagal menyimpan")).toBeInTheDocument();
  });

  it("offers no drag handle for a single category", async () => {
    actions.listCategoriesAction.mockResolvedValue([CATS[0]]);
    renderShop(<CategoriesPage />);
    await screen.findByText("Bawahan");
    expect(screen.queryByRole("button", { name: /Geser/ })).not.toBeInTheDocument();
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

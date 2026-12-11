import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fail, ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

import type { Product } from "../../schema";

const adjustStockAction = vi.fn();
vi.mock("../../actions/products.actions", () => ({ adjustStockAction }));

const { StockSection } = await import("../stock-section");

const variant = (over: object) => ({
  id: "v1",
  sku: "KAOS-M",
  options: { Ukuran: "M" },
  price: 1,
  compare_at_price: null,
  weight_grams: 1,
  track_stock: true,
  on_hand: 10,
  reserved: 2,
  ...over,
});
const PRODUCT = {
  id: "p1",
  variants: [variant({}), variant({ id: "v2", sku: "KAOS", options: {}, on_hand: 0, reserved: 0 })],
} as unknown as Product;

const user = userEvent.setup({ pointerEventsCheck: 0 });

async function openAdjust(sku = "KAOS-M") {
  renderShop(<StockSection product={PRODUCT} />);
  const row = screen.getByText(sku).closest("[data-variant]") as HTMLElement;
  await user.click(within(row).getByRole("button", { name: `Atur stok ${sku}` }));
  return screen.findByRole("dialog");
}

describe("StockSection", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lists each variant's stock with a history link", () => {
    renderShop(<StockSection product={PRODUCT} />);
    const row = screen.getByText("KAOS-M").closest("[data-variant]") as HTMLElement;
    expect(within(row).getByText("Ukuran: M")).toBeInTheDocument();
    expect(within(row).getByText("Stok 10 · dipesan 2 · tersedia 8")).toBeInTheDocument();
    expect(within(row).getByRole("link", { name: "Riwayat stok KAOS-M" })).toHaveAttribute(
      "href",
      "/stok?variant_id=v1"
    );
    expect(screen.getByText("Standar")).toBeInTheDocument();
  });

  it("asks for a reason on a correction", async () => {
    const dialog = within(await openAdjust());
    await user.click(dialog.getByRole("combobox", { name: /jenis/i }));
    await user.click(await screen.findByRole("option", { name: "Koreksi" }));
    await user.type(dialog.getByRole("textbox", { name: "Jumlah" }), "-2");
    expect(await dialog.findByText("Tulis alasan koreksi")).toBeInTheDocument();
    expect(dialog.getByRole("button", { name: "Simpan" })).toBeDisabled();
  });

  it("saves a correction with a negative quantity", async () => {
    adjustStockAction.mockResolvedValue(
      ok({ variant_id: "v1", on_hand: 8, reserved: 2, available: 6 })
    );
    const dialog = within(await openAdjust());
    await user.click(dialog.getByRole("combobox", { name: /jenis/i }));
    await user.click(await screen.findByRole("option", { name: "Koreksi" }));
    await user.type(dialog.getByRole("textbox", { name: "Jumlah" }), "-2");
    await user.type(dialog.getByRole("textbox", { name: "Catatan" }), "rusak");
    await user.click(dialog.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(adjustStockAction).toHaveBeenCalledWith({
        variant_id: "v1",
        type: "adjust",
        qty: -2,
        note: "rusak",
      })
    );
    expect(await screen.findByText("Stok diperbarui")).toBeInTheDocument();
  });

  it("rejects zero on goods received", async () => {
    const dialog = within(await openAdjust());
    await user.type(dialog.getByRole("textbox", { name: "Jumlah" }), "0");
    expect(await dialog.findByText("Jumlah minimal 1")).toBeInTheDocument();
  });

  it("receives goods without a note and toasts the API's refusal as-is", async () => {
    adjustStockAction.mockResolvedValue(fail("Stok tidak boleh di bawah jumlah dipesan", 409));
    const dialog = within(await openAdjust());
    await user.type(dialog.getByRole("textbox", { name: "Jumlah" }), "1500");
    expect(dialog.getByRole("textbox", { name: "Jumlah" })).toHaveValue("1.500");
    await user.click(dialog.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(adjustStockAction).toHaveBeenCalledWith({
        variant_id: "v1",
        type: "receive",
        qty: 1500,
      })
    );
    expect(await screen.findByText("Stok tidak boleh di bawah jumlah dipesan")).toBeInTheDocument();
  });
});

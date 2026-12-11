import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fail, ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

const adjustStockAction = vi.fn();
vi.mock("../../actions/products.actions", () => ({ adjustStockAction }));

const { StockAdjustModal } = await import("../stock-adjust-modal");

const user = userEvent.setup({ pointerEventsCheck: 0 });

const onClose = vi.fn();

async function openAdjust() {
  renderShop(
    <StockAdjustModal variant={{ id: "v1", sku: "KAOS-M", on_hand: 10 }} onClose={onClose} />
  );
  return screen.findByRole("dialog");
}

describe("StockAdjustModal", () => {
  beforeEach(() => vi.clearAllMocks());

  it("names the variant and its physical stock", async () => {
    await openAdjust();
    expect(screen.getByText("KAOS-M · fisik 10")).toBeInTheDocument();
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
    expect(onClose).toHaveBeenCalled();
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

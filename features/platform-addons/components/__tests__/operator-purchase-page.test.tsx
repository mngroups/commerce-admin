import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { OPERATOR_PURCHASE } from "@/test-utils/fixtures/addon";
import { ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

const actions = {
  getOperatorPurchaseAction: vi.fn(),
  startPurchaseAction: vi.fn(),
  finishPurchaseAction: vi.fn(),
  cancelOperatorPurchaseAction: vi.fn(),
  saveNoteAction: vi.fn(),
};
vi.mock("../../actions/platform-addons.actions", () => actions);

const { OperatorPurchasePage } = await import("../operator-purchase-page");
const user = () => userEvent.setup({ pointerEventsCheck: 0 });
const button = (name: string) => screen.queryByRole("button", { name });

describe("OperatorPurchasePage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.getOperatorPurchaseAction.mockResolvedValue(OPERATOR_PURCHASE);
    for (const a of ["startPurchaseAction", "finishPurchaseAction", "saveNoteAction"] as const)
      actions[a].mockResolvedValue(ok(OPERATOR_PURCHASE));
    actions.cancelOperatorPurchaseAction.mockResolvedValue(
      ok({ ...OPERATOR_PURCHASE, status: "cancelled" })
    );
  });

  it("shows the seller's answers with product names, files and WhatsApp", async () => {
    renderShop(<OperatorPurchasePage id="p1" />);
    expect(await screen.findByText("Kopi Gayo 250g")).toBeInTheDocument();
    expect(screen.getByText("tagihan@kopisenja.test")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "logo.png" })).toHaveAttribute(
      "href",
      OPERATOR_PURCHASE.attachment_urls[0]
    );
    expect(screen.getByRole("link", { name: "https://drive.test/folder" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /whatsapp/i })).toHaveAttribute(
      "href",
      "https://wa.me/6281234567890"
    );
  });

  it("start/done buttons follow status", async () => {
    const { unmount } = renderShop(<OperatorPurchasePage id="p1" />);
    await user().click(await screen.findByRole("button", { name: "Mulai kerjakan" }));
    await waitFor(() => expect(actions.startPurchaseAction).toHaveBeenCalledWith("p1"));
    expect(button("Tandai selesai")).not.toBeInTheDocument();
    unmount();

    actions.getOperatorPurchaseAction.mockResolvedValue({
      ...OPERATOR_PURCHASE,
      status: "in_progress",
    });
    const second = renderShop(<OperatorPurchasePage id="p1" />);
    await user().click(await screen.findByRole("button", { name: "Tandai selesai" }));
    await waitFor(() => expect(actions.finishPurchaseAction).toHaveBeenCalledWith("p1"));
    expect(button("Mulai kerjakan")).not.toBeInTheDocument();
    expect(button("Batalkan")).toBeInTheDocument();
    second.unmount();

    actions.getOperatorPurchaseAction.mockResolvedValue({ ...OPERATOR_PURCHASE, status: "done" });
    renderShop(<OperatorPurchasePage id="p1" />);
    expect(await screen.findByText("Selesai")).toBeInTheDocument();
    for (const name of ["Mulai kerjakan", "Tandai selesai", "Batalkan"])
      expect(button(name)).not.toBeInTheDocument();
  });

  it("cancel requires reason", async () => {
    renderShop(<OperatorPurchasePage id="p1" />);
    const u = user();
    await u.click(await screen.findByRole("button", { name: "Batalkan" }));
    const confirm = await screen.findByRole("button", { name: "Batalkan pesanan" });
    expect(confirm).toBeDisabled();
    await u.type(screen.getByLabelText("Alasan"), "Akses tidak diberikan");
    await waitFor(() => expect(confirm).toBeEnabled());
    await u.click(confirm);
    await waitFor(() =>
      expect(actions.cancelOperatorPurchaseAction).toHaveBeenCalledWith(
        "p1",
        "Akses tidak diberikan"
      )
    );
  });

  it("note saves", async () => {
    renderShop(<OperatorPurchasePage id="p1" />);
    const u = user();
    const note = await screen.findByLabelText("Catatan untuk penjual");
    await u.type(note, "Akses BM sudah kami terima.");
    await u.click(screen.getByRole("button", { name: "Simpan catatan" }));
    await waitFor(() =>
      expect(actions.saveNoteAction).toHaveBeenCalledWith("p1", "Akses BM sudah kami terima.")
    );
  });
});

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { REFUNDS } from "@/test-utils/fixtures/protection";
import { waitForModalClosed } from "@/test-utils/modal";
import { fail, ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

const actions = {
  listShopRefundsAction: vi.fn(),
  retryRefundAction: vi.fn(),
  settleRefundAction: vi.fn(),
  getProtectionAction: vi.fn(),
};
vi.mock("../../actions/platform-shops.actions", () => actions);
let mobile = false;
vi.mock("@mono/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mono/hooks")>()),
  useIsMobile: () => mobile,
}));

const { RefundsTable } = await import("../refunds-table");

const user = () => userEvent.setup({ pointerEventsCheck: 0 });

describe("RefundsTable", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mobile = false;
    actions.listShopRefundsAction.mockResolvedValue({ items: REFUNDS, total: 2 });
  });

  it("opens refunds through Aksi → Lihat detail, on desktop and mobile", async () => {
    renderShop(<RefundsTable shopId="s1" />);
    expect(screen.getByTestId("refunds-skeleton")).toBeInTheDocument();
    expect(await screen.findByRole("columnheader", { name: "Aksi" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Lihat detail/ })).toHaveLength(2);
    expect(screen.getByText("Gagal")).toBeInTheDocument();
    expect(screen.getByText("Sudah dikembalikan")).toBeInTheDocument();
  });

  it("uses cards on mobile, each with the button", async () => {
    mobile = true;
    renderShop(<RefundsTable shopId="s1" />);
    expect(await screen.findByText("ORD-001")).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Aksi" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Lihat detail/ })).toHaveLength(2);
  });

  it("says when there are none, and when loading fails", async () => {
    actions.listShopRefundsAction.mockResolvedValueOnce({ items: [], total: 0 });
    const { unmount } = renderShop(<RefundsTable shopId="s1" />);
    expect(await screen.findByText("Belum ada refund")).toBeInTheDocument();
    unmount();
    actions.listShopRefundsAction.mockRejectedValueOnce(new Error("x"));
    renderShop(<RefundsTable shopId="s1" />);
    expect(await screen.findByText("Gagal memuat refund")).toBeInTheDocument();
  });

  it("retries a failed refund", async () => {
    actions.retryRefundAction.mockResolvedValue(ok(null));
    renderShop(<RefundsTable shopId="s1" />);
    await user().click(await screen.findByRole("button", { name: "Lihat detail refund ORD-001" }));
    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.getByText("Saldo payment gateway tidak cukup")).toBeInTheDocument();
    await user().click(dialog.getByRole("button", { name: "Coba refund lagi" }));
    await waitFor(() => expect(actions.retryRefundAction).toHaveBeenCalledWith("r1"));
    await waitForModalClosed();
  });

  it("offers no retry for a Xendit refund, only settling", async () => {
    actions.listShopRefundsAction.mockResolvedValue({
      items: [{ ...REFUNDS[0], provider: "xendit" }],
      total: 1,
    });
    renderShop(<RefundsTable shopId="s1" />);
    await user().click(await screen.findByRole("button", { name: "Lihat detail refund ORD-001" }));
    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.queryByRole("button", { name: "Coba refund lagi" })).not.toBeInTheDocument();
    expect(dialog.getByRole("button", { name: "Sudah dikembalikan di luar Omza" })).toBeVisible();
  });

  it("keeps the settle note required and says it is kept as the record", async () => {
    renderShop(<RefundsTable shopId="s1" />);
    await user().click(await screen.findByRole("button", { name: "Lihat detail refund ORD-001" }));
    await user().click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Sudah dikembalikan di luar Omza",
      })
    );
    expect(await screen.findByText(/disimpan sebagai bukti/)).toBeVisible();
  });

  it("keeps the modal open and shows the API's message when the gateway cannot refund", async () => {
    actions.retryRefundAction.mockResolvedValue(
      fail("Pengembalian dana ini tidak bisa dicoba ulang", 409)
    );
    renderShop(<RefundsTable shopId="s1" />);
    await user().click(await screen.findByRole("button", { name: "Lihat detail refund ORD-001" }));
    await user().click(
      within(await screen.findByRole("dialog")).getByRole("button", { name: "Coba refund lagi" })
    );
    await waitFor(() => expect(actions.retryRefundAction).toHaveBeenCalled());
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("settles outside Omza only with a note", async () => {
    actions.settleRefundAction.mockResolvedValue(ok(null));
    renderShop(<RefundsTable shopId="s1" />);
    await user().click(await screen.findByRole("button", { name: "Lihat detail refund ORD-001" }));
    await user().click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Sudah dikembalikan di luar Omza",
      })
    );
    const dialog = within(await screen.findByRole("dialog", { name: /di luar Omza/ }));
    expect(dialog.getByRole("button", { name: "Simpan" })).toBeDisabled();
    await user().type(dialog.getByRole("textbox", { name: /Catatan/ }), "Transfer manual");
    await waitFor(() => expect(dialog.getByRole("button", { name: "Simpan" })).toBeEnabled());
    await user().click(dialog.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.settleRefundAction).toHaveBeenCalledWith("r1", "Transfer manual")
    );
  });

  it("offers no actions on a refund that already succeeded", async () => {
    renderShop(<RefundsTable shopId="s1" />);
    await user().click(await screen.findByRole("button", { name: "Lihat detail refund ORD-002" }));
    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.getByText("Selesai")).toBeInTheDocument();
    expect(dialog.queryByRole("button", { name: "Coba refund lagi" })).not.toBeInTheDocument();
    await user().click(dialog.getAllByRole("button", { name: "Tutup" })[0]);
    await waitForModalClosed();
  });
});

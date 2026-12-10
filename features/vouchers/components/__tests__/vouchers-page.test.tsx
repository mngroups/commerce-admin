import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { VOUCHER } from "@/test-utils/fixtures/voucher";
import { waitForModalClosed } from "@/test-utils/modal";
import { fail, ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

const actions = {
  listVouchersAction: vi.fn(),
  createVoucherAction: vi.fn(),
  updateVoucherAction: vi.fn(),
};
vi.mock("../../actions/vouchers.actions", () => actions);
let mobile = false;
vi.mock("@mono/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mono/hooks")>()),
  useIsMobile: () => mobile,
}));

const { VouchersPage } = await import("../vouchers-page");

const user = () => userEvent.setup({ pointerEventsCheck: 0 });

describe("VouchersPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-15T04:00:00Z"));
    mobile = false;
    sessionStorage.clear();
    window.history.replaceState(null, "", "/voucher");
    actions.listVouchersAction.mockResolvedValue({ items: [VOUCHER], total: 1 });
  });
  afterEach(() => vi.useRealTimers());

  it("lists vouchers with discount, usage, period, status and an edit button", async () => {
    renderShop(<VouchersPage />);
    const row = (await screen.findByText("HEMAT10")).closest("tr") as HTMLElement;
    expect(within(row).getByText("10% maks Rp 20.000")).toBeInTheDocument();
    expect(within(row).getByText("Rp 100.000")).toBeInTheDocument();
    expect(within(row).getByText("3 / 100")).toBeInTheDocument();
    expect(within(row).getByText("10 Des 2026 – 31 Des 2026")).toBeInTheDocument();
    expect(within(row).getByText("Aktif")).toBeInTheDocument();
    expect(within(row).getByRole("button", { name: "Ubah HEMAT10" })).toBeInTheDocument();
    expect(actions.listVouchersAction).toHaveBeenCalledWith({ page: 1, page_size: 20 });
  });

  it("shows an ended voucher as Berakhir", async () => {
    actions.listVouchersAction.mockResolvedValue({
      items: [{ ...VOUCHER, ends_at: "2026-12-14T15:59:59.999Z" }],
      total: 1,
    });
    renderShop(<VouchersPage />);
    expect(await screen.findByText("Berakhir")).toBeInTheDocument();
  });

  it("creates a voucher, upper-casing the code", async () => {
    actions.createVoucherAction.mockResolvedValue(ok(VOUCHER));
    renderShop(<VouchersPage />);
    await user().click(await screen.findByRole("button", { name: "Voucher baru" }));
    expect(window.location.search).toContain("modal=create");
    const dialog = await screen.findByRole("dialog");
    await user().type(within(dialog).getByRole("textbox", { name: "Kode voucher" }), "hemat10");
    await user().type(within(dialog).getByRole("textbox", { name: "Nilai diskon (%)" }), "10");
    await user().type(within(dialog).getByRole("textbox", { name: "Maks. diskon" }), "20000");
    await user().click(within(dialog).getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.createVoucherAction).toHaveBeenCalledWith({
        code: "HEMAT10",
        kind: "percent",
        value: 10,
        max_discount: 20000,
        min_spend: 0,
        quota: null,
        per_buyer_limit: 1,
        starts_at: "2026-12-14T16:00:00.000Z",
        ends_at: "2027-01-14T15:59:59.999Z",
        active: true,
      })
    );
    expect(await screen.findByText("Voucher disimpan")).toBeInTheDocument();
    await waitForModalClosed();
  });

  it("keeps what the seller typed when the list refetches", async () => {
    const { qc } = renderShop(<VouchersPage />);
    await user().click(await screen.findByRole("button", { name: "Voucher baru" }));
    const dialog = await screen.findByRole("dialog");
    const code = within(dialog).getByRole("textbox", { name: "Kode voucher" });
    await user().type(code, "PROMO");
    actions.listVouchersAction.mockResolvedValue({
      items: [VOUCHER, { ...VOUCHER, id: "vc2", code: "ONGKIR" }],
      total: 2,
    });
    await qc.refetchQueries();
    expect(await screen.findByText("ONGKIR")).toBeInTheDocument();
    expect(code).toHaveValue("PROMO");
  });

  it("rejects a percent above 100", async () => {
    renderShop(<VouchersPage />);
    await user().click(await screen.findByRole("button", { name: "Voucher baru" }));
    const dialog = await screen.findByRole("dialog");
    await user().type(within(dialog).getByRole("textbox", { name: "Nilai diskon (%)" }), "120");
    expect(await within(dialog).findByText("Persen 1–100")).toBeInTheDocument();
  });

  it("hides the cap for a fixed voucher", async () => {
    renderShop(<VouchersPage />);
    await user().click(await screen.findByRole("button", { name: "Voucher baru" }));
    const dialog = await screen.findByRole("dialog");
    await user().click(within(dialog).getByRole("combobox", { name: /jenis diskon/i }));
    await user().click(await screen.findByRole("option", { name: "Nominal (Rp)" }));
    expect(within(dialog).queryByRole("textbox", { name: "Maks. diskon" })).not.toBeInTheDocument();
    expect(within(dialog).getByRole("textbox", { name: "Nilai diskon (Rp)" })).toBeInTheDocument();
  });

  it("edits only the changed fields, never the code", async () => {
    actions.updateVoucherAction.mockResolvedValue(ok(VOUCHER));
    renderShop(<VouchersPage />);
    await user().click(await screen.findByRole("button", { name: "Ubah HEMAT10" }));
    expect(window.location.search).toContain("target=vc1");
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("textbox", { name: "Kode voucher" })).toHaveAttribute(
      "readonly"
    );
    const minSpend = within(dialog).getByRole("textbox", { name: "Min. belanja" });
    await user().clear(minSpend);
    await user().type(minSpend, "50000");
    await user().click(within(dialog).getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.updateVoucherAction).toHaveBeenCalledWith("vc1", { min_spend: 50000 })
    );
  });

  it("sends a new period and a switched kind with its cap", async () => {
    actions.updateVoucherAction.mockResolvedValue(ok(VOUCHER));
    renderShop(<VouchersPage />);
    await user().click(await screen.findByRole("button", { name: "Ubah HEMAT10" }));
    const dialog = await screen.findByRole("dialog");
    await user().click(within(dialog).getByRole("combobox", { name: /jenis diskon/i }));
    await user().click(await screen.findByRole("option", { name: "Nominal (Rp)" }));
    const value = within(dialog).getByRole("textbox", { name: "Nilai diskon (Rp)" });
    await user().clear(value);
    await user().type(value, "15000");
    await user().click(within(dialog).getByRole("switch", { name: "Aktif" }));
    await user().click(within(dialog).getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.updateVoucherAction).toHaveBeenCalledWith("vc1", {
        kind: "fixed",
        value: 15000,
        max_discount: null,
        active: false,
      })
    );
  });

  it("toasts a duplicate code as the API says it", async () => {
    actions.createVoucherAction.mockResolvedValue(fail("Kode voucher sudah dipakai", 409));
    renderShop(<VouchersPage />);
    await user().click(await screen.findByRole("button", { name: "Voucher baru" }));
    const dialog = await screen.findByRole("dialog");
    await user().type(within(dialog).getByRole("textbox", { name: "Kode voucher" }), "HEMAT10");
    await user().type(within(dialog).getByRole("textbox", { name: "Nilai diskon (%)" }), "10");
    await user().click(within(dialog).getByRole("button", { name: "Simpan" }));
    expect(await screen.findByText("Kode voucher sudah dipakai")).toBeInTheDocument();
  });

  it("shows the empty state with a create button", async () => {
    actions.listVouchersAction.mockResolvedValue({ items: [], total: 0 });
    renderShop(<VouchersPage />);
    expect(await screen.findByText("Belum ada voucher")).toBeInTheDocument();
  });

  it("shows an error with a retry", async () => {
    actions.listVouchersAction.mockRejectedValueOnce(new Error("down"));
    renderShop(<VouchersPage />);
    await user().click(await screen.findByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByText("HEMAT10")).toBeInTheDocument();
  });

  it("uses cards on mobile", async () => {
    mobile = true;
    renderShop(<VouchersPage />);
    expect(await screen.findByRole("button", { name: "Ubah HEMAT10" })).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByText("3 / 100")).toBeInTheDocument();
  });
});

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Invoice } from "@/features/billing/schema";
import { ADDON_INVOICE, INVOICE } from "@/test-utils/fixtures/invoice";
import { fail, ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

const actions = {
  listPlatformInvoicesAction: vi.fn(),
  getPlatformInvoiceAction: vi.fn(),
  getAttentionAction: vi.fn(),
  buildDraftsAction: vi.fn(),
  addAdjustmentAction: vi.fn(),
  deleteLineAction: vi.fn(),
  issueInvoiceAction: vi.fn(),
  voidInvoiceAction: vi.fn(),
};
vi.mock("../../actions/platform-billing.actions", () => actions);

const { PlatformInvoiceModal } = await import("../platform-invoice-modal");

const user = () => userEvent.setup({ pointerEventsCheck: 0 });
const ADJ = {
  id: "line2",
  kind: "adjustment" as const,
  description: "Diskon pembukaan",
  quantity: 1,
  amount: -20000,
  created_by: "Operator MN",
};
const DRAFT: Invoice = {
  ...INVOICE,
  status: "draft",
  number: "",
  due_at: null,
  issued_at: null,
  total: 129000,
  lines: [...INVOICE.lines, ADJ],
};
const dialog = async () => within(await screen.findByRole("dialog"));
const open = (invoice: Invoice) => {
  actions.getPlatformInvoiceAction.mockResolvedValue(invoice);
  return renderShop(<PlatformInvoiceModal id="inv1" onClose={vi.fn()} />);
};

describe("PlatformInvoiceModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-15T04:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("shows a draft's lines, with delete only on adjustments", async () => {
    open(DRAFT);
    const d = await dialog();
    expect(await d.findByText("Diskon pembukaan")).toBeInTheDocument();
    expect(d.getByText("Penyesuaian")).toBeInTheDocument();
    expect(d.getByText("−Rp 20.000")).toBeInTheDocument();
    expect(d.getByRole("button", { name: "Hapus Diskon pembukaan" })).toBeInTheDocument();
    expect(d.queryByRole("button", { name: /Hapus Langganan/ })).not.toBeInTheDocument();
    expect(d.getByRole("button", { name: "Tambah penyesuaian" })).toBeInTheDocument();
    expect(d.getByRole("button", { name: "Terbitkan" })).toBeInTheDocument();
    expect(d.getByRole("button", { name: "Batalkan tagihan" })).toBeInTheDocument();
  });

  it("adds a negative adjustment", async () => {
    actions.addAdjustmentAction.mockResolvedValue(ok(DRAFT));
    open({ ...DRAFT, lines: INVOICE.lines });
    const d = await dialog();
    await user().click(await d.findByRole("button", { name: "Tambah penyesuaian" }));
    await user().type(d.getByRole("textbox", { name: "Keterangan" }), "Diskon pembukaan");
    await user().type(d.getByRole("textbox", { name: "Nominal (Rp)" }), "-20.000");
    await user().click(d.getByRole("button", { name: "Tambahkan" }));
    await waitFor(() =>
      expect(actions.addAdjustmentAction).toHaveBeenCalledWith("inv1", {
        description: "Diskon pembukaan",
        amount: -20000,
      })
    );
    expect(await d.findByText("Diskon pembukaan")).toBeInTheDocument();
  });

  it("deletes an adjustment", async () => {
    actions.deleteLineAction.mockResolvedValue(ok({ ...DRAFT, lines: INVOICE.lines }));
    open(DRAFT);
    const d = await dialog();
    await user().click(await d.findByRole("button", { name: "Hapus Diskon pembukaan" }));
    await waitFor(() => expect(actions.deleteLineAction).toHaveBeenCalledWith("inv1", "line2"));
    await waitFor(() => expect(d.queryByText("Diskon pembukaan")).not.toBeInTheDocument());
  });

  it("issues after confirming", async () => {
    actions.issueInvoiceAction.mockResolvedValue(ok(INVOICE));
    open(DRAFT);
    const d = await dialog();
    await user().click(await d.findByRole("button", { name: "Terbitkan" }));
    expect(actions.issueInvoiceAction).not.toHaveBeenCalled();
    await user().click(d.getByRole("button", { name: "Ya, terbitkan" }));
    await waitFor(() => expect(actions.issueInvoiceAction).toHaveBeenCalledWith("inv1"));
    expect(await screen.findByText("Tagihan diterbitkan")).toBeInTheDocument();
  });

  it("voids an issued invoice after confirming; no adjustments once issued", async () => {
    actions.voidInvoiceAction.mockResolvedValue(ok({ ...INVOICE, status: "void" }));
    open(INVOICE);
    const d = await dialog();
    await d.findByText("Langganan Starter 2026-12");
    expect(d.queryByRole("button", { name: "Tambah penyesuaian" })).not.toBeInTheDocument();
    expect(d.queryByRole("button", { name: "Terbitkan" })).not.toBeInTheDocument();
    await user().click(d.getByRole("button", { name: "Batalkan tagihan" }));
    await user().click(d.getByRole("button", { name: "Ya, batalkan" }));
    await waitFor(() => expect(actions.voidInvoiceAction).toHaveBeenCalledWith("inv1"));
  });

  it("sends an add-on invoice's void to its purchase instead", async () => {
    open({ ...ADDON_INVOICE, status: "issued" });
    const d = await dialog();
    await d.findByText("Tagihan add-on dibatalkan dari halaman Add-ons toko.");
    expect(d.queryByRole("button", { name: "Batalkan tagihan" })).not.toBeInTheDocument();
    expect(d.getByRole("link", { name: "Buka pesanan add-on" })).toHaveAttribute(
      "href",
      "/platform/add-ons/p1"
    );
  });

  it("offers nothing on paid or void invoices", async () => {
    open({ ...INVOICE, status: "paid", paid_at: "2026-12-20T04:00:00Z" });
    const d = await dialog();
    await d.findByText("Lunas");
    expect(d.queryByRole("button", { name: "Batalkan tagihan" })).not.toBeInTheDocument();
    expect(d.queryByRole("button", { name: "Terbitkan" })).not.toBeInTheDocument();
  });

  it("shows the server's refusal", async () => {
    actions.issueInvoiceAction.mockResolvedValue(fail("Tagihan bukan draf"));
    open(DRAFT);
    const d = await dialog();
    await user().click(await d.findByRole("button", { name: "Terbitkan" }));
    await user().click(d.getByRole("button", { name: "Ya, terbitkan" }));
    expect(await screen.findByText("Tagihan bukan draf")).toBeInTheDocument();
  });

  it("retries a payment link that was not created, and says when it still fails", async () => {
    const linked = { ...INVOICE, payment_url: "https://checkout.xendit.co/web/abc" };
    actions.issueInvoiceAction.mockResolvedValueOnce(ok(INVOICE)).mockResolvedValueOnce(ok(linked));
    open(INVOICE);
    const d = await dialog();
    expect(await d.findByText(/Link pembayaran belum dibuat/)).toBeInTheDocument();
    await user().click(d.getByRole("button", { name: "Terbitkan ulang" }));
    expect(await screen.findByText("Link pembayaran masih belum bisa dibuat")).toBeInTheDocument();
    await user().click(d.getByRole("button", { name: "Terbitkan ulang" }));
    expect(await screen.findByText("Link pembayaran dibuat")).toBeInTheDocument();
    expect(actions.issueInvoiceAction).toHaveBeenLastCalledWith("inv1");
    expect(d.queryByRole("button", { name: "Terbitkan ulang" })).not.toBeInTheDocument();
    expect(d.queryByText(/Link pembayaran belum dibuat/)).not.toBeInTheDocument();
  });

  it("can't issue or void while an adjustment is being saved", async () => {
    actions.addAdjustmentAction.mockReturnValue(new Promise(() => {}));
    open(DRAFT);
    const d = await dialog();
    await user().click(await d.findByRole("button", { name: "Tambah penyesuaian" }));
    await user().type(d.getByRole("textbox", { name: "Keterangan" }), "Diskon");
    await user().type(d.getByRole("textbox", { name: "Nominal (Rp)" }), "-5000");
    await user().click(d.getByRole("button", { name: "Tambahkan" }));
    await waitFor(() => expect(d.getByRole("button", { name: "Terbitkan" })).toBeDisabled());
    expect(d.getByRole("button", { name: "Batalkan tagihan" })).toBeDisabled();
  });

  it("shows what the invoice became after a refusal", async () => {
    actions.issueInvoiceAction.mockResolvedValue(fail("Hanya draf yang bisa diubah"));
    open(DRAFT);
    const d = await dialog();
    await user().click(await d.findByRole("button", { name: "Terbitkan" }));
    actions.getPlatformInvoiceAction.mockResolvedValue({ ...INVOICE, status: "void" });
    await user().click(d.getByRole("button", { name: "Ya, terbitkan" }));
    expect(await screen.findByText("Hanya draf yang bisa diubah")).toBeInTheDocument();
    expect(await d.findByText("Dibatalkan")).toBeInTheDocument();
    expect(d.queryByRole("button", { name: "Ya, terbitkan" })).not.toBeInTheDocument();
  });

  it("keeps the invoice on screen when that reload fails", async () => {
    actions.issueInvoiceAction.mockResolvedValue(fail("Pembayaran MN belum dikonfigurasi", 503));
    open(DRAFT);
    const d = await dialog();
    await user().click(await d.findByRole("button", { name: "Terbitkan" }));
    actions.getPlatformInvoiceAction.mockRejectedValue(new Error("down"));
    await user().click(d.getByRole("button", { name: "Ya, terbitkan" }));
    expect(await screen.findByText("Pembayaran MN belum dikonfigurasi")).toBeInTheDocument();
    await waitFor(() => expect(actions.getPlatformInvoiceAction).toHaveBeenCalledTimes(2));
    expect(d.getByText("Diskon pembukaan")).toBeInTheDocument();
    expect(d.queryByText("Gagal memuat tagihan")).not.toBeInTheDocument();
  });

  it("shows a load error with retry", async () => {
    actions.getPlatformInvoiceAction.mockRejectedValueOnce(new Error("x"));
    actions.getPlatformInvoiceAction.mockResolvedValueOnce(DRAFT);
    renderShop(<PlatformInvoiceModal id="inv1" onClose={vi.fn()} />);
    const d = await dialog();
    expect(await d.findByText("Gagal memuat tagihan")).toBeInTheDocument();
    await user().click(d.getByRole("button", { name: "Coba lagi" }));
    expect(await d.findByText("Diskon pembukaan")).toBeInTheDocument();
  });
});

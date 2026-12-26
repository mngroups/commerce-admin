import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ADDON_INVOICE, INVOICE, UPFRONT_INVOICE } from "@/test-utils/fixtures/invoice";
import { waitForModalClosed } from "@/test-utils/modal";
import { renderShop } from "@/test-utils/render-shop";

const actions = {
  listInvoicesAction: vi.fn(),
  getInvoiceAction: vi.fn(),
  payInvoiceAction: vi.fn(),
};
vi.mock("../../actions/billing.actions", () => actions);
const payWithSnap = vi.fn();
vi.mock("@/lib/payments/snap", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/payments/snap")>()),
  payWithSnap,
}));
let mobile = false;
vi.mock("@mono/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mono/hooks")>()),
  useIsMobile: () => mobile,
}));

const { InvoicesPage } = await import("../invoices-page");

const user = () => userEvent.setup({ pointerEventsCheck: 0 });
const PAY_URL = "https://checkout.xendit.co/inv-1";

describe("InvoicesPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-15T04:00:00Z"));
    mobile = false;
    window.history.replaceState(null, "", "/pengaturan/tagihan");
    actions.listInvoicesAction.mockResolvedValue({ items: [INVOICE], total: 1 });
    actions.getInvoiceAction.mockResolvedValue(INVOICE);
  });
  afterEach(() => vi.useRealTimers());

  it("lists invoices with period, total, due date, status and a detail button", async () => {
    renderShop(<InvoicesPage />);
    const row = (await screen.findByText("OMZ/2612/0001")).closest("tr") as HTMLElement;
    expect(within(row).getByText("Des 2026")).toBeInTheDocument();
    expect(within(row).getByText("Rp 149.000")).toBeInTheDocument();
    expect(within(row).getByText("28 Des 2026")).toBeInTheDocument();
    expect(within(row).getByText("Belum dibayar")).toBeInTheDocument();
    expect(
      within(row).getByRole("button", { name: "Lihat detail OMZ/2612/0001" })
    ).toBeInTheDocument();
    expect(actions.listInvoicesAction).toHaveBeenCalledWith({ page: 1, page_size: 20 });
  });

  it("shows a late invoice and a dash for a missing due date", async () => {
    actions.listInvoicesAction.mockResolvedValue({
      items: [
        { ...INVOICE, due_at: "2026-12-01T00:00:00Z" },
        { ...INVOICE, id: "inv2", number: "OMZ/2612/0002", due_at: null },
      ],
      total: 2,
    });
    renderShop(<InvoicesPage />);
    expect(await screen.findByText("Terlambat")).toBeInTheDocument();
    const row = screen.getByText("OMZ/2612/0002").closest("tr") as HTMLElement;
    expect(within(row).getByText("–")).toBeInTheDocument();
  });

  it("shows cards on mobile", async () => {
    mobile = true;
    renderShop(<InvoicesPage />);
    const card = (await screen.findByText("OMZ/2612/0001")).closest("article") as HTMLElement;
    expect(within(card).getByText("Rp 149.000")).toBeInTheDocument();
    expect(within(card).getByText(/Des 2026/)).toBeInTheDocument();
    expect(within(card).getByText("Belum dibayar")).toBeInTheDocument();
    expect(
      within(card).getByRole("button", { name: "Lihat detail OMZ/2612/0001" })
    ).toBeInTheDocument();
  });

  it("shows a skeleton while loading", () => {
    actions.listInvoicesAction.mockReturnValue(new Promise(() => {}));
    renderShop(<InvoicesPage />);
    expect(screen.getByTestId("invoice-list-skeleton")).toBeInTheDocument();
  });

  it("shows the empty state", async () => {
    actions.listInvoicesAction.mockResolvedValue({ items: [], total: 0 });
    renderShop(<InvoicesPage />);
    expect(await screen.findByText("Belum ada tagihan")).toBeInTheDocument();
  });

  it("shows an error with a retry", async () => {
    actions.listInvoicesAction.mockRejectedValueOnce(new Error("boom"));
    renderShop(<InvoicesPage />);
    expect(await screen.findByText("Gagal memuat tagihan")).toBeInTheDocument();
    await user().click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByText("OMZ/2612/0001")).toBeInTheDocument();
  });

  it("opens the detail with its lines, total and Bayar", async () => {
    renderShop(<InvoicesPage />);
    await user().click(await screen.findByRole("button", { name: "Lihat detail OMZ/2612/0001" }));
    expect(window.location.search).toContain("modal=detail");
    expect(window.location.search).toContain("target=inv1");
    const dialog = await screen.findByRole("dialog");
    expect(await within(dialog).findByText("Langganan")).toBeInTheDocument();
    expect(within(dialog).getByText("Langganan Starter 2026-12")).toBeInTheDocument();
    expect(within(dialog).getAllByText("Rp 149.000").length).toBeGreaterThanOrEqual(2);
    expect(within(dialog).getByText("14 Des 2026")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Bayar" })).toBeEnabled();
    expect(within(dialog).queryByText(/Link pembayaran belum tersedia/)).not.toBeInTheDocument();
  });

  it("Bayar asks the API for a live link, then opens the popup", async () => {
    const popup = { provider: "midtrans", token: "tok", client_key: "SB-k", sandbox: true };
    actions.payInvoiceAction.mockResolvedValue({ ...INVOICE, payment_url: PAY_URL, popup });
    renderShop(<InvoicesPage />);
    await user().click(await screen.findByRole("button", { name: "Lihat detail OMZ/2612/0001" }));
    const dialog = await screen.findByRole("dialog");
    await user().click(await within(dialog).findByRole("button", { name: "Bayar" }));
    expect(actions.payInvoiceAction).toHaveBeenCalledWith("inv1");
    expect(payWithSnap).toHaveBeenCalledWith(popup, PAY_URL, expect.any(Object));
  });

  it("close refetches and keeps Bayar", async () => {
    actions.payInvoiceAction.mockResolvedValue({ ...INVOICE, payment_url: PAY_URL });
    payWithSnap.mockImplementation(async (_p, _u, cb: { onDone: () => void }) => cb.onDone());
    renderShop(<InvoicesPage />);
    await user().click(await screen.findByRole("button", { name: "Lihat detail OMZ/2612/0001" }));
    const dialog = await screen.findByRole("dialog");
    await user().click(await within(dialog).findByRole("button", { name: "Bayar" }));
    expect(await within(dialog).findByText("Menunggu konfirmasi pembayaran")).toBeInTheDocument();
    await vi.waitFor(() => expect(actions.getInvoiceAction.mock.calls.length).toBeGreaterThan(1));
    expect(within(dialog).getByRole("button", { name: "Bayar" })).toBeEnabled();
  });

  it("toasts a refused pay and refetches the invoice", async () => {
    actions.payInvoiceAction.mockRejectedValue(
      new Error("Tagihan ini sudah lunas atau dibatalkan")
    );
    renderShop(<InvoicesPage />);
    await user().click(await screen.findByRole("button", { name: "Lihat detail OMZ/2612/0001" }));
    const dialog = await screen.findByRole("dialog");
    await user().click(await within(dialog).findByRole("button", { name: "Bayar" }));
    expect(await screen.findByText("Tagihan ini sudah lunas atau dibatalkan")).toBeInTheDocument();
    await vi.waitFor(() => expect(actions.getInvoiceAction.mock.calls.length).toBeGreaterThan(1));
    expect(payWithSnap).not.toHaveBeenCalled();
  });

  it("shows when a paid invoice was paid, without a pay button", async () => {
    actions.getInvoiceAction.mockResolvedValue({
      ...INVOICE,
      status: "paid",
      paid_at: "2026-12-20T04:00:00Z",
      payment_url: PAY_URL,
    });
    renderShop(<InvoicesPage />);
    await user().click(await screen.findByRole("button", { name: "Lihat detail OMZ/2612/0001" }));
    const dialog = await screen.findByRole("dialog");
    expect(await within(dialog).findByText("20 Des 2026")).toBeInTheDocument();
    expect(within(dialog).getByText("Lunas")).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Bayar" })).not.toBeInTheDocument();
  });

  it("loads a deep-linked invoice that is not on this page", async () => {
    window.history.replaceState(null, "", "/pengaturan/tagihan?modal=detail&target=inv-other");
    actions.getInvoiceAction.mockResolvedValue({
      ...INVOICE,
      id: "inv-other",
      number: "OMZ/2610/0001",
      period: "2026-10",
    });
    renderShop(<InvoicesPage />);
    const dialog = await screen.findByRole("dialog");
    expect(await within(dialog).findByText(/OMZ\/2610\/0001/)).toBeInTheDocument();
    expect(actions.getInvoiceAction).toHaveBeenCalledWith("inv-other");
  });

  it("says so inside the modal when the invoice fails to load", async () => {
    window.history.replaceState(null, "", "/pengaturan/tagihan?modal=detail&target=missing");
    actions.getInvoiceAction.mockRejectedValue(new Error("Tagihan tidak ditemukan"));
    renderShop(<InvoicesPage />);
    const dialog = await screen.findByRole("dialog");
    expect(await within(dialog).findByText("Gagal memuat tagihan")).toBeInTheDocument();
  });

  it("closes the detail with ×", async () => {
    renderShop(<InvoicesPage />);
    await user().click(await screen.findByRole("button", { name: "Lihat detail OMZ/2612/0001" }));
    const dialog = await screen.findByRole("dialog");
    await within(dialog).findByText("Langganan");
    await user().click(within(dialog).getByRole("button", { name: /tutup|close/i }));
    await waitForModalClosed();
    expect(window.location.search).not.toContain("modal=detail");
  });

  it("shows an add-on invoice by its add-on, with an Add-on badge and a link to the purchase", async () => {
    actions.listInvoicesAction.mockResolvedValue({ items: [ADDON_INVOICE], total: 1 });
    actions.getInvoiceAction.mockResolvedValue(ADDON_INVOICE);
    renderShop(<InvoicesPage />);
    const row = (await screen.findByText("OMZ/2612/0009")).closest("tr") as HTMLElement;
    expect(within(row).getByText("Setup Iklan Meta")).toBeInTheDocument();
    expect(within(row).getByText("Add-on")).toBeInTheDocument();
    await user().click(within(row).getByRole("button", { name: "Lihat detail OMZ/2612/0009" }));
    expect(await screen.findByRole("link", { name: "Lihat pembelian" })).toHaveAttribute(
      "href",
      "/add-ons/pembelian/p1"
    );
  });

  it("shows an upfront invoice by its setup line, badged and titled Di muka", async () => {
    actions.listInvoicesAction.mockResolvedValue({ items: [UPFRONT_INVOICE], total: 1 });
    actions.getInvoiceAction.mockResolvedValue(UPFRONT_INVOICE);
    renderShop(<InvoicesPage />);
    const row = (await screen.findByText("OMZ/2612/0010")).closest("tr") as HTMLElement;
    expect(within(row).getByText("Biaya setup Omza Mulai")).toBeInTheDocument();
    expect(within(row).getByText("Di muka")).toBeInTheDocument();
    await user().click(within(row).getByRole("button", { name: "Lihat detail OMZ/2612/0010" }));
    const dialog = within(await screen.findByRole("dialog"));
    expect(await dialog.findByText("Di muka")).toBeInTheDocument();
    expect(dialog.queryByText("Periode")).not.toBeInTheDocument();
  });
});

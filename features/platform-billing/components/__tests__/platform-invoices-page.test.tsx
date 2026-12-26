import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ADDON_INVOICE, INVOICE, UPFRONT_INVOICE } from "@/test-utils/fixtures/invoice";
import { ATTENTION } from "@/test-utils/fixtures/platform-billing";
import { ok } from "@/test-utils/query";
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
let mobile = false;
vi.mock("@mono/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mono/hooks")>()),
  useIsMobile: () => mobile,
}));

const { PlatformInvoicesPage } = await import("../platform-invoices-page");

const user = () => userEvent.setup({ pointerEventsCheck: 0 });
const DRAFT = {
  ...INVOICE,
  id: "inv2",
  status: "draft" as const,
  number: "",
  due_at: null,
  issued_at: null,
};
const EMPTY_ATTENTION = { trials_ended: [], overdue: [] };

describe("PlatformInvoicesPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-15T04:00:00Z"));
    mobile = false;
    window.history.replaceState(null, "", "/platform/tagihan");
    actions.listPlatformInvoicesAction.mockResolvedValue({ items: [INVOICE, DRAFT], total: 2 });
    actions.getAttentionAction.mockResolvedValue(EMPTY_ATTENTION);
    actions.getPlatformInvoiceAction.mockResolvedValue(INVOICE);
  });
  afterEach(() => vi.useRealTimers());

  it("lists invoices with shop, period, total, status and a detail button", async () => {
    renderShop(<PlatformInvoicesPage />);
    const row = (await screen.findByText("OMZ/2612/0001")).closest("tr") as HTMLElement;
    expect(within(row).getByText("Toko Contoh")).toBeInTheDocument();
    expect(within(row).getByText("Des 2026")).toBeInTheDocument();
    expect(within(row).getByText("Rp 149.000")).toBeInTheDocument();
    expect(within(row).getByText("Belum dibayar")).toBeInTheDocument();
    expect(
      within(row).getByRole("button", { name: "Lihat detail OMZ/2612/0001" })
    ).toBeInTheDocument();
    const draft = screen
      .getByRole("button", { name: "Lihat detail draf Toko Contoh" })
      .closest("tr") as HTMLElement;
    expect(within(draft).getByText("—")).toBeInTheDocument();
    expect(within(draft).getByText("Draf")).toBeInTheDocument();
    expect(actions.listPlatformInvoicesAction).toHaveBeenCalledWith({ page: 1, page_size: 20 });
  });

  it("opens an invoice in the detail modal through the URL", async () => {
    renderShop(<PlatformInvoicesPage />);
    await user().click(await screen.findByRole("button", { name: "Lihat detail OMZ/2612/0001" }));
    const dialog = within(await screen.findByRole("dialog"));
    expect(await dialog.findByText("Langganan Starter 2026-12")).toBeInTheDocument();
    expect(window.location.search).toBe("?modal=detail&target=inv1");
    expect(actions.getPlatformInvoiceAction).toHaveBeenCalledWith("inv1");
  });

  it("filters by status tab and by month", async () => {
    renderShop(<PlatformInvoicesPage />);
    await screen.findByText("OMZ/2612/0001");
    await user().click(screen.getByRole("tab", { name: "Draf" }));
    await waitFor(() =>
      expect(actions.listPlatformInvoicesAction).toHaveBeenLastCalledWith({
        page: 1,
        page_size: 20,
        status: "draft",
      })
    );
    expect(window.location.search).toBe("?status=draft");
    await user().click(screen.getByRole("combobox", { name: /bulan/i }));
    await user().click(await screen.findByRole("option", { name: "Nov 2026" }));
    await waitFor(() =>
      expect(actions.listPlatformInvoicesAction).toHaveBeenLastCalledWith({
        page: 1,
        page_size: 20,
        status: "draft",
        period: "2026-11",
      })
    );
  });

  it("filters by kind and shows an add-on invoice by its add-on", async () => {
    actions.listPlatformInvoicesAction.mockResolvedValue({ items: [ADDON_INVOICE], total: 1 });
    renderShop(<PlatformInvoicesPage />);
    const row = (await screen.findByText("OMZ/2612/0009")).closest("tr") as HTMLElement;
    expect(within(row).getByText("Setup Iklan Meta")).toBeInTheDocument();
    expect(within(row).getByText("Add-on")).toBeInTheDocument();
    await user().click(screen.getByRole("combobox", { name: /jenis/i }));
    await user().click(await screen.findByRole("option", { name: "Add-on" }));
    await waitFor(() =>
      expect(actions.listPlatformInvoicesAction).toHaveBeenLastCalledWith({
        page: 1,
        page_size: 20,
        kind: "addon",
      })
    );
    expect(window.location.search).toBe("?kind=addon");
  });

  it("filters by the upfront kind and names the invoice by its setup line", async () => {
    actions.listPlatformInvoicesAction.mockResolvedValue({ items: [UPFRONT_INVOICE], total: 1 });
    renderShop(<PlatformInvoicesPage />);
    const row = (await screen.findByText("OMZ/2612/0010")).closest("tr") as HTMLElement;
    expect(within(row).getByText("Biaya setup Omza Mulai")).toBeInTheDocument();
    expect(within(row).getByText("Di muka")).toBeInTheDocument();
    await user().click(screen.getByRole("combobox", { name: /jenis/i }));
    await user().click(await screen.findByRole("option", { name: "Di muka" }));
    await waitFor(() =>
      expect(actions.listPlatformInvoicesAction).toHaveBeenLastCalledWith({
        page: 1,
        page_size: 20,
        kind: "upfront",
      })
    );
    expect(window.location.search).toBe("?kind=upfront");
  });

  it("builds this month's drafts and reports the counts", async () => {
    actions.buildDraftsAction.mockResolvedValue(ok({ created: 2, updated: 1, skipped: 3 }));
    renderShop(<PlatformInvoicesPage />);
    await screen.findByText("OMZ/2612/0001");
    await user().click(screen.getByRole("button", { name: "Buat draf" }));
    expect(await screen.findByText("2 dibuat, 1 diperbarui, 3 dilewati")).toBeInTheDocument();
    await waitFor(() => expect(actions.listPlatformInvoicesAction).toHaveBeenCalledTimes(2));
  });

  it("shows the attention panel with links to the shops", async () => {
    actions.getAttentionAction.mockResolvedValue(ATTENTION);
    renderShop(<PlatformInvoicesPage />);
    const trials = await screen.findByRole("region", { name: "Uji coba selesai" });
    expect(within(trials).getByRole("link", { name: "Toko Contoh" })).toHaveAttribute(
      "href",
      "/platform/toko/shop-1"
    );
    const overdue = screen.getByRole("region", { name: "Lewat jatuh tempo" });
    expect(within(overdue).getByText("OMZ/2611/0003")).toBeInTheDocument();
    expect(within(overdue).getByRole("link", { name: "Toko Telat" })).toHaveAttribute(
      "href",
      "/platform/toko/shop-2"
    );
    expect(within(overdue).getByText("Rp 250.000")).toBeInTheDocument();
    expect(within(overdue).getByText("14 hari")).toBeInTheDocument();
  });

  it("marks an overdue up-front invoice", async () => {
    actions.getAttentionAction.mockResolvedValue({
      trials_ended: [],
      overdue: [{ ...ATTENTION.overdue[0], kind: "upfront" }],
    });
    renderShop(<PlatformInvoicesPage />);
    const overdue = await screen.findByRole("region", { name: "Lewat jatuh tempo" });
    expect(within(overdue).getByText("Di muka")).toBeInTheDocument();
  });

  it("hides the attention panel when nothing needs action", async () => {
    renderShop(<PlatformInvoicesPage />);
    await screen.findByText("OMZ/2612/0001");
    await waitFor(() => expect(actions.getAttentionAction).toHaveBeenCalled());
    expect(screen.queryByRole("region", { name: "Uji coba selesai" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Lewat jatuh tempo" })).not.toBeInTheDocument();
  });

  it("shows empty and error states", async () => {
    actions.listPlatformInvoicesAction.mockResolvedValue({ items: [], total: 0 });
    const { unmount } = renderShop(<PlatformInvoicesPage />);
    expect(await screen.findByText("Belum ada tagihan")).toBeInTheDocument();
    unmount();
    actions.listPlatformInvoicesAction.mockRejectedValue(new Error("x"));
    renderShop(<PlatformInvoicesPage />);
    expect(await screen.findByText("Gagal memuat tagihan")).toBeInTheDocument();
  });

  it("uses cards on mobile", async () => {
    mobile = true;
    renderShop(<PlatformInvoicesPage />);
    expect(await screen.findByText("OMZ/2612/0001 · Des 2026")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getAllByText("Toko Contoh")).toHaveLength(2);
  });
});

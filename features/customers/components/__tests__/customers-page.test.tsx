import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CUSTOMER } from "@/test-utils/fixtures/customer";
import { OPEN_PLAN, SHOP_PLAN } from "@/test-utils/fixtures/plan";
import { OWNER, renderShop } from "@/test-utils/render-shop";

const listCustomersAction = vi.fn();
vi.mock("../../actions/customers.actions", () => ({ listCustomersAction }));
const getShopPlanAction = vi.fn();
vi.mock("@/features/plan/actions/plan.actions", () => ({
  getShopPlanAction,
  getStaffUsageAction: vi.fn(),
}));
const download = vi.fn();
vi.mock("../../hooks/use-download", () => ({
  useDownload: () => ({ download, isDownloading: false }),
}));
let mobile = false;
vi.mock("@mono/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mono/hooks")>()),
  useIsMobile: () => mobile,
}));

const { CustomersPage } = await import("../customers-page");

const { first_order_at: _f, note: _n, orders: _o, ...ITEM } = CUSTOMER;

describe("CustomersPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mobile = false;
    getShopPlanAction.mockResolvedValue(OPEN_PLAN);
    window.history.replaceState(null, "", "/pelanggan");
    listCustomersAction.mockResolvedValue({
      items: [
        ITEM,
        { ...ITEM, buyer_id: "b2", name: null, email: "anon@contoh.id", marketing_consent: false },
      ],
      total: 2,
    });
  });

  it("lists customers, a dash for a missing name, the consent badge and a detail button", async () => {
    renderShop(<CustomersPage />);
    const row = (await screen.findByText("Budi Santoso")).closest("tr") as HTMLElement;
    expect(within(row).getByText("Setuju promosi")).toBeInTheDocument();
    expect(within(row).getByText("Rp 470.000")).toBeInTheDocument();
    expect(within(row).getByText("1.200")).toBeInTheDocument();
    expect(within(row).getByRole("link", { name: "Lihat detail Budi Santoso" })).toHaveAttribute(
      "href",
      "/pelanggan/b1"
    );
    const anon = screen.getByText("anon@contoh.id").closest("tr") as HTMLElement;
    expect(within(anon).getByText("—")).toBeInTheDocument();
    expect(within(anon).queryByText("Setuju promosi")).not.toBeInTheDocument();
    expect(listCustomersAction).toHaveBeenCalledWith({ page: 1, page_size: 20 });
  });

  describe("a phone-only customer", () => {
    const PHONE_ONLY = { ...ITEM, name: null, email: null, phone: "+6281234567890" };
    beforeEach(() => listCustomersAction.mockResolvedValue({ items: [PHONE_ONLY], total: 1 }));

    it("shows dashes for name and email, and names the detail button by phone", async () => {
      renderShop(<CustomersPage />);
      const row = (await screen.findByText("+6281234567890")).closest("tr") as HTMLElement;
      expect(within(row).getAllByText("—")).toHaveLength(2);
      expect(
        within(row).getByRole("link", { name: "Lihat detail +6281234567890" })
      ).toBeInTheDocument();
    });

    it("shows the phone on the mobile card", async () => {
      mobile = true;
      renderShop(<CustomersPage />);
      expect(await screen.findByText("+6281234567890")).toBeInTheDocument();
    });
  });

  it("searches through the URL", async () => {
    renderShop(<CustomersPage />);
    await screen.findByText("Budi Santoso");
    await userEvent.type(screen.getByRole("searchbox"), "budi");
    await waitFor(() =>
      expect(listCustomersAction).toHaveBeenLastCalledWith({
        page: 1,
        page_size: 20,
        search: "budi",
      })
    );
  });

  it("exports the CSV through the download hook", async () => {
    renderShop(<CustomersPage />);
    await userEvent.click(await screen.findByRole("link", { name: "Ekspor CSV" }));
    expect(download).toHaveBeenCalledWith("/pelanggan/export", "pelanggan.csv");
  });

  it("locks the export on a plan without it and says which plan has it", async () => {
    getShopPlanAction.mockResolvedValue(SHOP_PLAN);
    renderShop(<CustomersPage />);
    expect(
      await screen.findByText(
        "Ekspor pelanggan tidak termasuk paket Omza Mulai. Tersedia di paket Omza Tumbuh."
      )
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ekspor CSV" })).toBeDisabled();
    expect(screen.queryByRole("link", { name: "Ekspor CSV" })).not.toBeInTheDocument();
    expect(await screen.findByText("Budi Santoso")).toBeInTheDocument();
  });

  it("hides the export without shop.customer:export", async () => {
    renderShop(<CustomersPage />, {
      permissions: OWNER.filter((p) => p !== "shop.customer:export"),
    });
    await screen.findByText("Budi Santoso");
    expect(screen.queryByRole("link", { name: "Ekspor CSV" })).not.toBeInTheDocument();
  });

  it("shows the empty state", async () => {
    listCustomersAction.mockResolvedValue({ items: [], total: 0 });
    renderShop(<CustomersPage />);
    expect(await screen.findByText("Belum ada pelanggan")).toBeInTheDocument();
  });

  it("says so when a search finds nobody", async () => {
    window.history.replaceState(null, "", "/pelanggan?search=zz");
    listCustomersAction.mockResolvedValue({ items: [], total: 0 });
    renderShop(<CustomersPage />);
    expect(await screen.findByText("Tidak ada pelanggan yang cocok")).toBeInTheDocument();
  });

  it("shows an error with a retry", async () => {
    listCustomersAction.mockRejectedValueOnce(new Error("down"));
    renderShop(<CustomersPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByText("Budi Santoso")).toBeInTheDocument();
  });

  it("uses cards on mobile", async () => {
    mobile = true;
    renderShop(<CustomersPage />);
    expect(
      await screen.findByRole("link", { name: "Lihat detail Budi Santoso" })
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});

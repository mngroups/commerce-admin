import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CATALOG, PURCHASE } from "@/test-utils/fixtures/addon";
import { renderShop } from "@/test-utils/render-shop";

const actions = {
  getCatalogAction: vi.fn(),
  listPurchasesAction: vi.fn(),
};
vi.mock("../../actions/addons.actions", () => actions);
let mobile = false;
vi.mock("@mono/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mono/hooks")>()),
  useIsMobile: () => mobile,
}));

const { AddonsPage } = await import("../addons-page");

describe("AddonsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mobile = false;
    actions.getCatalogAction.mockResolvedValue(CATALOG);
    actions.listPurchasesAction.mockResolvedValue({ items: [PURCHASE], total: 1 });
  });

  it("shows each add-on as a card with its price and a detail link", async () => {
    renderShop(<AddonsPage />);
    const card = (await screen.findByRole("heading", { name: "Setup Iklan Meta" })).closest(
      "article"
    ) as HTMLElement;
    expect(within(card).getByText("Tim kami menyiapkan akun iklan Meta.")).toBeInTheDocument();
    expect(within(card).getByText("Rp 750.000")).toBeInTheDocument();
    expect(
      within(card).getByRole("link", { name: "Lihat detail Setup Iklan Meta" })
    ).toHaveAttribute("href", "/add-ons/ads-setup-meta");
  });

  it("lists past purchases with status and a detail button", async () => {
    renderShop(<AddonsPage />);
    const row = (await screen.findByText("Menunggu pembayaran")).closest("tr") as HTMLElement;
    expect(within(row).getByText("Setup Iklan Meta")).toBeInTheDocument();
    expect(within(row).getByRole("link", { name: /Lihat detail/ })).toHaveAttribute(
      "href",
      "/add-ons/pembelian/p1"
    );
    expect(actions.listPurchasesAction).toHaveBeenCalledWith({ page: 1, page_size: 20 });
  });

  it("tells a shop that cannot buy why, and still shows the catalog", async () => {
    actions.getCatalogAction.mockResolvedValue({
      ...CATALOG,
      buyable: false,
      blocked_reason: "Toko ini tidak bisa membeli add-on",
    });
    renderShop(<AddonsPage />);
    expect(await screen.findByText("Toko ini tidak bisa membeli add-on")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Setup Iklan Meta" })).toBeInTheDocument();
  });

  it("says so when nothing is for sale or bought yet; cards on mobile", async () => {
    mobile = true;
    actions.getCatalogAction.mockResolvedValue({ ...CATALOG, items: [] });
    actions.listPurchasesAction.mockResolvedValue({ items: [PURCHASE], total: 1 });
    renderShop(<AddonsPage />);
    expect(await screen.findByText("Belum ada add-on yang dijual")).toBeInTheDocument();
    const card = (await screen.findByText("Menunggu pembayaran")).closest("article");
    expect(card).not.toBeNull();
  });
});

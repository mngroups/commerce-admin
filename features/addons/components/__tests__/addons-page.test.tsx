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

  it("a card shows tagline, the first four points, the price and Pesan sekarang", async () => {
    renderShop(<AddonsPage />);
    const card = (await screen.findByRole("heading", { name: "Setup Iklan Meta" })).closest(
      "article"
    ) as HTMLElement;
    expect(within(card).getByText("Facebook & Instagram")).toBeInTheDocument();
    const points = within(card)
      .getAllByRole("listitem")
      .map((li) => li.textContent);
    expect(points).toEqual([
      "Business Manager dan akun iklan",
      "Pixel dan Conversions API",
      "Katalog produk tersambung",
      "Kampanye pertama tayang",
    ]);
    expect(within(card).queryByText("Template UTM")).not.toBeInTheDocument();
    expect(
      within(card).queryByText("Tim kami menyiapkan akun iklan Meta.")
    ).not.toBeInTheDocument();
    expect(within(card).getByText("Sekali bayar")).toBeInTheDocument();
    expect(within(card).getByText("Rp 750.000")).toBeInTheDocument();
    expect(within(card).getByRole("link", { name: "Pesan sekarang" })).toHaveAttribute(
      "href",
      "/add-ons/ads-setup-meta"
    );
    expect(card.querySelector('[data-color="blue"]')).not.toBeNull();
  });

  it("repeated points are all shown without a duplicate-key warning", async () => {
    const warn = vi.spyOn(console, "error").mockImplementation(() => {});
    actions.getCatalogAction.mockResolvedValue({
      ...CATALOG,
      items: [{ ...CATALOG.items[0], highlights: ["Sama", "Sama"] }],
    });
    renderShop(<AddonsPage />);
    expect(await screen.findAllByText("Sama")).toHaveLength(2);
    expect(warn.mock.calls.flat().join(" ")).not.toMatch(/same key/);
    warn.mockRestore();
  });

  it("a card without points shows the summary", async () => {
    actions.getCatalogAction.mockResolvedValue({
      ...CATALOG,
      items: [{ ...CATALOG.items[0], highlights: [], tagline: "" }],
    });
    renderShop(<AddonsPage />);
    const card = (await screen.findByRole("heading", { name: "Setup Iklan Meta" })).closest(
      "article"
    ) as HTMLElement;
    expect(within(card).getByText("Tim kami menyiapkan akun iklan Meta.")).toBeInTheDocument();
    expect(within(card).queryByRole("list")).not.toBeInTheDocument();
    expect(within(card).queryByText("Facebook & Instagram")).not.toBeInTheDocument();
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

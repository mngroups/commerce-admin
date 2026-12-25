import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRouter } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ADDON, CATALOG, PURCHASE } from "@/test-utils/fixtures/addon";
import { ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

const assign = vi.fn();
const actions = {
  getCatalogAction: vi.fn(),
  getAddonAction: vi.fn(),
  buyAddonAction: vi.fn(),
  presignMaterialAction: vi.fn(),
};
vi.mock("../../actions/addons.actions", () => actions);
// The product picker reads products; picking is stubbed to one product.
vi.mock("@/features/storefront/components/product-picker", () => ({
  ProductPicker: ({ onChange }: { onChange: (ids: string[]) => void }) => (
    <button type="button" onClick={() => onChange(["prod-1"])}>
      Pilih produk
    </button>
  ),
}));

const { AddonDetailPage } = await import("../addon-detail-page");
const user = () => userEvent.setup({ pointerEventsCheck: 0 });
const push = () => useRouter().push;

describe("AddonDetailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.getCatalogAction.mockResolvedValue(CATALOG);
    actions.getAddonAction.mockResolvedValue(ADDON);
    actions.buyAddonAction.mockResolvedValue(ok(PURCHASE));
    assign.mockReset();
    vi.stubGlobal("location", { ...window.location, assign });
  });

  it("shows what is included, the price and that the ad budget is separate", async () => {
    renderShop(<AddonDetailPage code="ads-setup-meta" />);
    expect(await screen.findByRole("heading", { name: "Setup Iklan Meta" })).toBeInTheDocument();
    expect(screen.getByText(/Pixel dan CAPI/)).toBeInTheDocument();
    expect(screen.getByText("Rp 750.000")).toBeInTheDocument();
    expect(
      screen.getByText("Budget iklan dibayar langsung ke Meta/TikTok, tidak termasuk harga ini.")
    ).toBeInTheDocument();
  });

  it("renders only the add-on's own fields", async () => {
    actions.getAddonAction.mockResolvedValue({ ...ADDON, code: "foto", form_fields: ["notes"] });
    renderShop(<AddonDetailPage code="foto" />);
    expect(await screen.findByLabelText("Catatan")).toBeInTheDocument();
    expect(screen.queryByLabelText("Nomor WhatsApp")).not.toBeInTheDocument();
    expect(screen.queryByText("Pilih produk")).not.toBeInTheDocument();
    expect(screen.queryByText(/Budget iklan dibayar/)).not.toBeInTheDocument();
  });

  it("refuses a bad WhatsApp number before buying", async () => {
    renderShop(<AddonDetailPage code="ads-setup-meta" />);
    const u = user();
    await u.type(await screen.findByLabelText("Nomor WhatsApp"), "123");
    await u.type(screen.getByLabelText("Budget iklan harian"), "100000");
    await u.click(screen.getByText("Pilih produk"));
    await u.click(screen.getByRole("button", { name: "Beli & bayar" }));
    expect(await screen.findByText("Nomor WhatsApp tidak valid")).toBeInTheDocument();
    expect(actions.buyAddonAction).not.toHaveBeenCalled();
  });

  it("buys, opens the payment page and goes to the purchase", async () => {
    renderShop(<AddonDetailPage code="ads-setup-meta" />);
    const u = user();
    await u.type(await screen.findByLabelText("Nomor WhatsApp"), "081234567890");
    await u.type(screen.getByLabelText("Budget iklan harian"), "100000");
    await u.click(screen.getByText("Pilih produk"));
    await u.click(screen.getByRole("button", { name: "Beli & bayar" }));
    await waitFor(() =>
      expect(actions.buyAddonAction).toHaveBeenCalledWith("ads-setup-meta", {
        contact_whatsapp: "081234567890",
        daily_budget: 100_000,
        product_ids: ["prod-1"],
        attachments: [],
        material_link: null,
        notes: null,
      })
    );
    await waitFor(() => expect(assign).toHaveBeenCalledWith("https://pay.test/inv_1"));
    expect(push()).toHaveBeenCalledWith("/add-ons/pembelian/p1");
  });

  it("disables buying for a shop that cannot buy", async () => {
    actions.getCatalogAction.mockResolvedValue({
      ...CATALOG,
      buyable: false,
      blocked_reason: "Toko ini tidak bisa membeli add-on",
    });
    renderShop(<AddonDetailPage code="ads-setup-meta" />);
    expect(await screen.findByText("Toko ini tidak bisa membeli add-on")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Beli & bayar" })).toBeDisabled();
  });
});

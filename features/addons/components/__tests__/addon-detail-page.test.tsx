import { fireEvent, screen, waitFor, within } from "@testing-library/react";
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

  it("shows header badge, Yang Anda dapat, the description as paragraphs and Cara kerjanya", async () => {
    actions.getAddonAction.mockResolvedValue({
      ...ADDON,
      description: "Sekali setup, lalu selesai.\n\nBudget iklan dibayar langsung ke Meta.",
    });
    const { container } = renderShop(<AddonDetailPage code="ads-setup-meta" />);
    expect(await screen.findByRole("heading", { name: "Setup Iklan Meta" })).toBeInTheDocument();
    expect(container.querySelector('[data-color="blue"]')).not.toBeNull();
    expect(screen.getByText("Facebook & Instagram")).toBeInTheDocument();
    const got = screen.getByRole("heading", { name: "Yang Anda dapat" })
      .parentElement as HTMLElement;
    expect(within(got).getAllByRole("listitem")).toHaveLength(5);
    expect(screen.getByText("Sekali setup, lalu selesai.").tagName).toBe("P");
    expect(screen.getByText("Budget iklan dibayar langsung ke Meta.").tagName).toBe("P");
    expect(screen.getByRole("heading", { name: "Cara kerjanya" })).toBeInTheDocument();
    for (const step of [
      "Isi data di bawah, lalu bayar",
      "Tim kami menghubungi lewat WhatsApp",
      "Pesanan selesai dan statusnya jadi Selesai",
    ]) {
      expect(screen.getByText(step)).toBeInTheDocument();
    }
    expect(screen.queryByText(/Meta\/TikTok, tidak termasuk/)).not.toBeInTheDocument();
    expect(screen.getAllByText("Rp 750.000").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Dikerjakan setelah lunas").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Bisa dibatalkan selama belum dibayar").length).toBeGreaterThan(0);
  });

  it("repeated points and paragraphs render without a duplicate-key warning", async () => {
    const warn = vi.spyOn(console, "error").mockImplementation(() => {});
    actions.getAddonAction.mockResolvedValue({
      ...ADDON,
      highlights: ["Sama", "Sama"],
      description: "Ulang.\n\nUlang.",
    });
    renderShop(<AddonDetailPage code="ads-setup-meta" />);
    expect(await screen.findAllByText("Sama")).toHaveLength(2);
    expect(screen.getAllByText("Ulang.")).toHaveLength(2);
    expect(warn.mock.calls.flat().join(" ")).not.toMatch(/same key/);
    warn.mockRestore();
  });

  it("a fast double click places one order", async () => {
    renderShop(<AddonDetailPage code="ads-setup-meta" />);
    const u = user();
    await u.type(await screen.findByLabelText("Nomor WhatsApp"), "081234567890");
    await u.type(screen.getByLabelText("Budget iklan harian"), "100000");
    await u.click(screen.getByText("Pilih produk"));
    const form = screen.getByRole("form", { name: "Data untuk tim kami" });
    fireEvent.submit(form);
    fireEvent.submit(form);
    await waitFor(() => expect(actions.buyAddonAction).toHaveBeenCalled());
    await waitFor(() => expect(push()).toHaveBeenCalled());
    expect(actions.buyAddonAction).toHaveBeenCalledTimes(1);
  });

  it("the bottom bar sticks inside the content column, so the sidebar never covers the price", async () => {
    renderShop(<AddonDetailPage code="ads-setup-meta" />);
    await screen.findByRole("heading", { name: "Cara kerjanya" });
    const bar = screen.getByTestId("order-bar");
    expect(bar.className).toMatch(/\bsticky\b/);
    expect(bar.className).toMatch(/\bbottom-0\b/);
    expect(bar.className).not.toMatch(/\b(fixed|inset-x-0)\b/);
    expect(within(bar).getByText("Rp 750.000")).toBeInTheDocument();
  });

  it("an add-on without points has no Yang Anda dapat section", async () => {
    actions.getAddonAction.mockResolvedValue({ ...ADDON, highlights: [] });
    renderShop(<AddonDetailPage code="ads-setup-meta" />);
    expect(await screen.findByRole("heading", { name: "Cara kerjanya" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Yang Anda dapat" })).not.toBeInTheDocument();
  });

  it("both order buttons are disabled while the purchase is being placed", async () => {
    actions.buyAddonAction.mockReturnValue(new Promise(() => {}));
    renderShop(<AddonDetailPage code="ads-setup-meta" />);
    const u = user();
    await u.type(await screen.findByLabelText("Nomor WhatsApp"), "081234567890");
    await u.type(screen.getByLabelText("Budget iklan harian"), "100000");
    await u.click(screen.getByText("Pilih produk"));
    const buttons = screen.getAllByRole("button", { name: "Pesan & bayar" });
    expect(buttons).toHaveLength(2);
    await u.click(buttons[0]!);
    await waitFor(() => {
      for (const b of screen.getAllByRole("button", { name: "Pesan & bayar" })) {
        expect(b).toBeDisabled();
      }
    });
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
    await u.click(screen.getAllByRole("button", { name: "Pesan & bayar" })[0]!);
    expect(await screen.findByText("Nomor WhatsApp tidak valid")).toBeInTheDocument();
    expect(actions.buyAddonAction).not.toHaveBeenCalled();
  });

  it("buys, opens the payment page and goes to the purchase", async () => {
    renderShop(<AddonDetailPage code="ads-setup-meta" />);
    const u = user();
    await u.type(await screen.findByLabelText("Nomor WhatsApp"), "081234567890");
    await u.type(screen.getByLabelText("Budget iklan harian"), "100000");
    await u.click(screen.getByText("Pilih produk"));
    await u.click(screen.getAllByRole("button", { name: "Pesan & bayar" })[0]!);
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
    const buttons = screen.getAllByRole("button", { name: "Pesan & bayar" });
    expect(buttons).toHaveLength(2);
    for (const b of buttons) expect(b).toBeDisabled();
  });
});

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { INVOICE } from "@/test-utils/fixtures/invoice";
import { waitForModalClosed } from "@/test-utils/modal";
import { fail, ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";
import {
  mockShopDetail,
  OPERATOR,
  SETUP_SUBSCRIPTION,
  shopDetailActions,
} from "@/test-utils/shop-detail";

const actions = shopDetailActions();
vi.mock("../../actions/platform-shops.actions", () => actions);
vi.mock("../../actions/shop-owners.actions", () => ({
  listShopOwnersAction: vi.fn().mockResolvedValue({ items: [] }),
}));

const { ShopDetailPage } = await import("../shop-detail-page");

const user = () => userEvent.setup({ pointerEventsCheck: 0 });
const open = async (sub: object = {}) => {
  actions.getSubscriptionAction.mockResolvedValue({ ...SETUP_SUBSCRIPTION, ...sub });
  renderShop(<ShopDetailPage id="s1" />, { permissions: OPERATOR });
  const card = await screen.findByRole("region", { name: "Langganan" });
  await user().click(await within(card).findByRole("button", { name: "Buat tagihan setup" }));
  return within(await screen.findByRole("dialog"));
};
type Dialog = Awaited<ReturnType<typeof open>>;
const press = (dialog: Dialog, name: string | RegExp) =>
  user().click(dialog.getByRole("button", { name }));
const confirm = (dialog: Dialog) => dialog.getByRole("button", { name: "Buat draf" });
const draft = (id: string, total: number) => ({
  ...INVOICE,
  id,
  kind: "upfront" as const,
  status: "draft" as const,
  number: "",
  total,
});

describe("SetupInvoiceModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, "", "/platform/toko/s1");
    mockShopDetail(actions);
  });

  it("bills the agreed setup price and links the draft to where it is issued", async () => {
    actions.createSetupInvoiceAction.mockResolvedValue(
      ok({ items: [draft("i1", 3500000)], setup_state: "unpaid" })
    );
    const dialog = await open();
    expect(dialog.getByText("Biaya setup Omza Tumbuh")).toBeInTheDocument();
    expect(dialog.getByTestId("setup-total")).toHaveTextContent("Rp 3.500.000");
    await user().click(confirm(dialog));
    await waitFor(() =>
      expect(actions.createSetupInvoiceAction).toHaveBeenCalledWith("s1", {
        split: false,
        extras: [],
      })
    );
    const done = within(await screen.findByRole("dialog", { name: "Draf tagihan dibuat" }));
    expect(done.getByText(/belum dikirim ke toko/)).toBeInTheDocument();
    expect(done.getByRole("link", { name: /Rp 3\.500\.000/ })).toHaveAttribute(
      "href",
      "/platform/tagihan?modal=detail&target=i1"
    );
    await user().click(done.getByRole("button", { name: "Selesai" }));
    await waitForModalClosed();
  });

  it("adds the presets and a free row, and shows both halves of a split", async () => {
    actions.createSetupInvoiceAction.mockResolvedValue(
      ok({ items: [draft("i1", 2075001), draft("i2", 2075000)], setup_state: "unpaid" })
    );
    const dialog = await open();
    await press(dialog, /50 produk · Rp 250\.000/);
    await press(dialog, /Teks SEO 50 produk · Rp 150\.000/);
    await press(dialog, /Revisi 1 putaran · Rp 250\.000/);
    await press(dialog, "Baris lain");
    const names = dialog.getAllByRole("textbox", { name: /keterangan/i });
    const amounts = dialog.getAllByRole("textbox", { name: /nominal/i });
    expect(names).toHaveLength(4);
    expect(names[0]).toHaveValue("Tambahan 50 produk");
    expect(confirm(dialog)).toBeDisabled();
    await user().type(names[3], "  Foto produk  ");
    await user().type(amounts[3], "1001");
    expect(dialog.getByTestId("setup-total")).toHaveTextContent("Rp 4.151.001");
    await user().click(dialog.getByRole("checkbox", { name: /Bagi dua/ }));
    expect(dialog.getByTestId("setup-halves")).toHaveTextContent("Rp 2.075.501");
    expect(dialog.getByTestId("setup-halves")).toHaveTextContent("Rp 2.075.500");
    await waitFor(() => expect(confirm(dialog)).toBeEnabled());
    await user().click(confirm(dialog));
    await waitFor(() =>
      expect(actions.createSetupInvoiceAction).toHaveBeenCalledWith("s1", {
        split: true,
        extras: [
          { description: "Tambahan 50 produk", amount: 250000 },
          { description: "Teks SEO 50 produk", amount: 150000 },
          { description: "Revisi 1 putaran", amount: 250000 },
          { description: "Foto produk", amount: 1001 },
        ],
      })
    );
    expect(await screen.findByRole("link", { name: /Tagihan 2 dari 2/ })).toHaveAttribute(
      "href",
      "/platform/tagihan?modal=detail&target=i2"
    );
  });

  it("offers no split and no SEO text on Mulai", async () => {
    const dialog = await open({ plan_code: "mulai", agreed_setup_price: 1000000 });
    expect(dialog.queryByRole("checkbox", { name: /Bagi dua/ })).not.toBeInTheDocument();
    expect(dialog.queryByRole("button", { name: /Teks SEO/ })).not.toBeInTheDocument();
    expect(dialog.getByRole("button", { name: /^50 produk/ })).toBeInTheDocument();
  });

  it("stops at ten rows and lets one be removed", async () => {
    const dialog = await open();
    for (let i = 0; i < 10; i++) await press(dialog, "Baris lain");
    expect(dialog.getByRole("button", { name: "Baris lain" })).toBeDisabled();
    expect(dialog.getByRole("button", { name: /^50 produk/ })).toBeDisabled();
    expect(dialog.getByText("Maksimal 10 tambahan")).toBeInTheDocument();
    await press(dialog, "Hapus tambahan 1");
    expect(dialog.getByRole("button", { name: "Baris lain" })).toBeEnabled();
  });

  it("refuses an amount under Rp 1.000", async () => {
    const dialog = await open();
    await press(dialog, "Baris lain");
    await user().type(dialog.getByRole("textbox", { name: /keterangan/i }), "Foto");
    await user().type(dialog.getByRole("textbox", { name: /nominal/i }), "999");
    expect(await dialog.findByText("Rp 1.000 sampai Rp 1.000.000.000")).toBeInTheDocument();
    expect(confirm(dialog)).toBeDisabled();
  });

  it("has nothing to bill when setup is free and there are no extras", async () => {
    const dialog = await open({ setup_state: "waived", agreed_setup_price: 0 });
    expect(dialog.getByText("Tidak ada biaya setup yang disepakati.")).toBeInTheDocument();
    expect(confirm(dialog)).toBeDisabled();
  });

  it.each([
    ["Tagihan setup toko ini sudah ada. Batalkan dulu untuk membuat yang baru.", 409],
    ["Biaya setup terlalu kecil untuk dibagi dua", 422],
  ])("shows the API's refusal %s", async (message, status) => {
    actions.createSetupInvoiceAction.mockResolvedValue(fail(message, status));
    const dialog = await open();
    await user().click(confirm(dialog));
    expect(await dialog.findByRole("alert")).toHaveTextContent(message);
    await waitFor(() => expect(actions.getSubscriptionAction.mock.calls.length).toBeGreaterThan(1));
    await press(dialog, "Batal");
    await waitForModalClosed();
  });
});

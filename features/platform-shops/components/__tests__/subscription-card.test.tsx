import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SETTINGS } from "@/test-utils/fixtures/shop";
import { ok } from "@/test-utils/query";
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
const card = () => screen.findByRole("region", { name: "Langganan" });
const show = async (sub: object = {}, permissions = OPERATOR) => {
  actions.getSubscriptionAction.mockResolvedValue({ ...SETUP_SUBSCRIPTION, ...sub });
  renderShop(<ShopDetailPage id="s1" />, { permissions });
  const region = await card();
  await within(region).findByText("Status");
  return within(region);
};
const button = (region: ReturnType<typeof within>, name: string) =>
  region.queryByRole("button", { name });

describe("SubscriptionCard — setup", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, "", "/platform/toko/s1");
    mockShopDetail(actions);
  });

  it("shows a shop being prepared, with both setup actions and no period", async () => {
    const sub = await show();
    expect(sub.getByText("Penyiapan")).toBeInTheDocument();
    expect(sub.getByText("Setup")).toBeInTheDocument();
    expect(sub.getByText("Belum ditagih")).toBeInTheDocument();
    expect(sub.queryByText("Periode berakhir")).not.toBeInTheDocument();
    expect(button(sub, "Buat tagihan setup")).toBeInTheDocument();
    expect(button(sub, "Buka toko")).toBeInTheDocument();
    expect(button(sub, "Aktifkan")).not.toBeInTheDocument();
  });

  it("shows no period row for an active subscription without a period end", async () => {
    const sub = await show({ status: "active", current_period_end: null });
    expect(sub.getByText("Paket")).toBeInTheDocument();
    expect(sub.queryByText("Periode berakhir")).not.toBeInTheDocument();
  });

  it.each([
    ["unpaid", "Belum dibayar"],
    ["partial", "Sebagian"],
    ["paid", "Lunas"],
  ])("says setup is %s and offers no second bill", async (state, label) => {
    const sub = await show({ setup_state: state });
    expect(sub.getByText(label)).toBeInTheDocument();
    expect(button(sub, "Buat tagihan setup")).not.toBeInTheDocument();
    expect(button(sub, "Buka toko")).toBeInTheDocument();
  });

  it("links an unsettled setup to the invoices that bill it", async () => {
    const sub = await show({ setup_state: "unpaid" });
    expect(sub.getByRole("link", { name: "Lihat di Tagihan toko" })).toHaveAttribute(
      "href",
      "/platform/tagihan"
    );
  });

  it("still bills extras in setup when setup itself is free", async () => {
    const sub = await show({ setup_state: "waived", agreed_setup_price: 0 });
    expect(sub.getByText("Tanpa biaya")).toBeInTheDocument();
    expect(button(sub, "Buat tagihan setup")).toBeInTheDocument();
  });

  it("can still bill a shop opened before its setup was billed", async () => {
    const sub = await show({
      status: "trial",
      setup_state: "none",
      opened_at: "2026-12-20T04:00:00.000Z",
      opened_unpaid: true,
    });
    expect(button(sub, "Buat tagihan setup")).toBeInTheDocument();
    expect(button(sub, "Buka toko")).not.toBeInTheDocument();
    expect(sub.getByText("20 Des 2026, sebelum setup lunas")).toBeInTheDocument();
  });

  it("shows no setup line or buttons for an API without setup", async () => {
    const sub = await show({ status: "trial", setup_state: undefined });
    expect(sub.queryByText("Setup")).not.toBeInTheDocument();
    expect(button(sub, "Buat tagihan setup")).not.toBeInTheDocument();
    expect(button(sub, "Buka toko")).not.toBeInTheDocument();
  });

  it("shows nothing about setup for a cancelled subscription", async () => {
    const sub = await show({ status: "cancelled" });
    expect(sub.queryByText("Setup")).not.toBeInTheDocument();
    expect(button(sub, "Buat tagihan setup")).not.toBeInTheDocument();
  });

  it("hides billing without the billing permission", async () => {
    const sub = await show({ setup_state: "none" }, ["platform.shop:manage"]);
    expect(button(sub, "Buat tagihan setup")).not.toBeInTheDocument();
    expect(button(sub, "Buka toko")).toBeInTheDocument();
    expect(sub.queryByRole("link", { name: /Tagihan toko/ })).not.toBeInTheDocument();
  });

  it("hides opening without the shop permission", async () => {
    const sub = await show({}, ["platform.billing:manage"]);
    expect(button(sub, "Buka toko")).not.toBeInTheDocument();
  });

  it("does not promise a start today, and says how setup is billed, in Ganti paket", async () => {
    const sub = await show({ setup_state: "unpaid" });
    await user().click(sub.getByRole("button", { name: "Ganti paket" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog).not.toHaveTextContent("dimulai hari ini");
    expect(dialog).not.toHaveTextContent("bulan aktivasi");
  });

  const UNBILLED = "Ditagih di muka lewat “Buat tagihan setup”.";
  const PARTS =
    "Tagihan setup yang sudah ada tidak ikut berubah: batalkan semua bagiannya, lalu buat lagi.";
  const SETTLED =
    "Tagihan setup yang sudah ada tidak ikut berubah. Kalau ada selisih, tambahkan penyesuaian di tagihan bulanan setelah toko buka.";

  it.each([
    ["none", UNBILLED],
    ["waived", UNBILLED],
    ["unpaid", PARTS],
    ["partial", SETTLED],
    ["paid", SETTLED],
  ])("says what a plan change does to setup that is %s", async (state, hint) => {
    const sub = await show({ setup_state: state });
    await user().click(sub.getByRole("button", { name: "Ganti paket" }));
    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.getByText(hint)).toBeInTheDocument();
  });

  it("says setup is billed once for a shop that was activated", async () => {
    const sub = await show({ status: "active", activated_at: "2026-12-01T04:00:00.000Z" });
    await user().click(sub.getByRole("button", { name: "Ganti paket" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Langganan baru dimulai hari ini");
    expect(dialog).toHaveTextContent("Setup ditagih sekali");
    expect(dialog).not.toHaveTextContent("bulan aktivasi");
  });

  it("does not promise a start today for a cancelled shop that was never opened", async () => {
    const sub = await show({ status: "cancelled" });
    await user().click(sub.getByRole("button", { name: "Mulai langganan" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog).not.toHaveTextContent("dimulai hari ini");
    expect(dialog).toHaveTextContent("kembali ke Penyiapan");
  });

  it("says from the answer that a restarted shop is back in Penyiapan", async () => {
    actions.startSubscriptionAction.mockResolvedValue(ok(SETUP_SUBSCRIPTION));
    const sub = await show({ status: "cancelled" });
    await user().click(sub.getByRole("button", { name: "Mulai langganan" }));
    const dialog = within(await screen.findByRole("dialog"));
    await user().click(dialog.getByRole("combobox", { name: /^paket/i }));
    await user().click(await screen.findByRole("option", { name: /Omza Mulai/ }));
    await user().click(dialog.getByRole("button", { name: "Simpan" }));
    expect(
      await screen.findByText("Paket disimpan. Toko masuk Penyiapan sampai dibuka.")
    ).toBeInTheDocument();
  });

  it("says Mode uji still bills setup", async () => {
    actions.getPlatformShopAction.mockResolvedValue({ ...SETTINGS, is_sandbox: true });
    renderShop(<ShopDetailPage id="s1" />, { permissions: OPERATOR });
    const mode = await screen.findByRole("region", { name: "Mode uji" });
    await waitFor(() => expect(mode).toHaveTextContent("Tagihan setup tetap bisa dibuat"));
  });
});

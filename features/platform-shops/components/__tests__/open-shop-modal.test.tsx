import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SETTINGS } from "@/test-utils/fixtures/shop";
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
const card = () => screen.findByRole("region", { name: "Langganan" });
const open = async (sub: object = {}, shop: object = {}) => {
  actions.getSubscriptionAction.mockResolvedValue({ ...SETUP_SUBSCRIPTION, ...sub });
  actions.getPlatformShopAction.mockResolvedValue({ ...SETTINGS, ...shop });
  renderShop(<ShopDetailPage id="s1" />, { permissions: OPERATOR });
  await user().click(await within(await card()).findByRole("button", { name: "Buka toko" }));
  return within(await screen.findByRole("dialog"));
};
const confirm = (dialog: Awaited<ReturnType<typeof open>>) =>
  dialog.getByRole("button", { name: "Buka toko" });
const unpaidBox = { name: "Buka walau setup belum lunas" };

describe("OpenShopModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, "", "/platform/toko/s1");
    mockShopDetail(actions);
    actions.openShopAction.mockResolvedValue(ok({ ...SETUP_SUBSCRIPTION, status: "trial" }));
  });

  it.each(["paid", "waived"])("opens a shop with setup %s without asking", async (state) => {
    const dialog = await open({ setup_state: state });
    expect(dialog.queryByRole("checkbox", unpaidBox)).not.toBeInTheDocument();
    await user().click(confirm(dialog));
    await waitFor(() => expect(actions.openShopAction).toHaveBeenCalledWith("s1", {}));
    await waitForModalClosed();
    expect(await screen.findByText("Toko dibuka. Gratis 1 bulan dimulai.")).toBeInTheDocument();
  });

  it.each(["none", "unpaid", "partial"])("needs a tick when setup is %s", async (state) => {
    const dialog = await open({ setup_state: state });
    expect(confirm(dialog)).toBeDisabled();
    await user().click(dialog.getByRole("checkbox", unpaidBox));
    await user().click(confirm(dialog));
    await waitFor(() =>
      expect(actions.openShopAction).toHaveBeenCalledWith("s1", { accept_unpaid: true })
    );
  });

  it("cannot open a shop in Mode uji, ticked or not", async () => {
    const dialog = await open({ setup_state: "unpaid" }, { is_sandbox: true });
    expect(dialog.getByText("Matikan Mode uji dulu")).toBeInTheDocument();
    expect(dialog.queryByRole("checkbox", unpaidBox)).not.toBeInTheDocument();
    expect(confirm(dialog)).toBeDisabled();
  });

  it("cannot open a closed shop", async () => {
    const dialog = await open({ setup_state: "paid" }, { status: "suspended" });
    expect(dialog.getByText("Toko sedang ditutup. Buka kembali dulu.")).toBeInTheDocument();
    expect(confirm(dialog)).toBeDisabled();
  });

  it.each([
    ["Toko sudah dibuka", 422, { ...SETUP_SUBSCRIPTION, status: "trial", setup_state: "paid" }],
    ["Toko belum punya paket", 404, null],
  ])("toasts “%s” when the shop is no longer in setup", async (message, status, now) => {
    actions.openShopAction.mockResolvedValue(fail(message, status));
    const dialog = await open({ setup_state: "paid" });
    actions.getSubscriptionAction.mockResolvedValue(now);
    await user().click(confirm(dialog));
    await waitForModalClosed();
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.getAllByText(message)).toHaveLength(1);
    await waitFor(() => expect(window.location.search).not.toContain("modal="));
  });

  it("says once that Mode uji was turned on meanwhile, and stays open", async () => {
    actions.openShopAction.mockResolvedValue(fail("Matikan Mode uji dulu", 422));
    const dialog = await open({ setup_state: "paid" });
    actions.getPlatformShopAction.mockResolvedValue({ ...SETTINGS, is_sandbox: true });
    await user().click(confirm(dialog));
    await waitFor(() => expect(confirm(dialog)).toBeDisabled());
    expect(screen.getAllByText("Matikan Mode uji dulu")).toHaveLength(1);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("shows the API's refusal and asks for the tick once the shop is read again", async () => {
    actions.openShopAction.mockResolvedValue(fail("Setup belum lunas", 409));
    const dialog = await open({ setup_state: "paid" });
    actions.getSubscriptionAction.mockResolvedValue({
      ...SETUP_SUBSCRIPTION,
      setup_state: "unpaid",
    });
    await user().click(confirm(dialog));
    expect(await dialog.findByRole("alert")).toHaveTextContent("Setup belum lunas");
    expect(await dialog.findByRole("checkbox", unpaidBox)).toBeInTheDocument();
    expect(screen.getAllByText("Setup belum lunas")).toHaveLength(1);
    await user().click(dialog.getByRole("button", { name: "Batal" }));
    await waitForModalClosed();
  });
});

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EMPTY_LOCATION } from "@/test-utils/fixtures/location";
import { PLANS, SUBSCRIPTION } from "@/test-utils/fixtures/plan";
import { PROTECTION } from "@/test-utils/fixtures/protection";
import { SETTINGS } from "@/test-utils/fixtures/shop";
import { waitForModalClosed } from "@/test-utils/modal";
import { fail, ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

const actions = {
  listPlatformShopsAction: vi.fn(),
  createPlatformShopAction: vi.fn(),
  getPlatformShopAction: vi.fn(),
  getSubscriptionAction: vi.fn(),
  listPlansAction: vi.fn(),
  startSubscriptionAction: vi.fn(),
  changeSubscriptionAction: vi.fn(),
  getPlatformLocationAction: vi.fn(),
  setPlatformLocationAction: vi.fn(),
  setPlatformSandboxAction: vi.fn(),
  getProtectionAction: vi.fn(),
  setProtectionAction: vi.fn(),
  listShopRefundsAction: vi.fn(),
  retryRefundAction: vi.fn(),
  settleRefundAction: vi.fn(),
};
vi.mock("../../actions/platform-shops.actions", () => actions);
vi.mock("../../actions/shop-owners.actions", () => ({
  listShopOwnersAction: vi.fn().mockResolvedValue({ items: [] }),
}));

const { ShopDetailPage } = await import("../shop-detail-page");

const user = () => userEvent.setup({ pointerEventsCheck: 0 });
const card = () => screen.findByRole("region", { name: "Langganan" });
const OVERRIDE = { ...SUBSCRIPTION, mall_fee_bps_override: 150, effective_mall_fee_bps: 150 };

describe("ShopDetailPage — subscription", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, "", "/platform/toko/s1");
    actions.getPlatformShopAction.mockResolvedValue(SETTINGS);
    actions.getSubscriptionAction.mockResolvedValue(SUBSCRIPTION);
    actions.listPlansAction.mockResolvedValue(PLANS);
    actions.getPlatformLocationAction.mockResolvedValue(EMPTY_LOCATION);
    actions.getProtectionAction.mockResolvedValue(PROTECTION);
    actions.listShopRefundsAction.mockResolvedValue({ items: [], total: 0 });
  });

  it("puts the danger zone last", async () => {
    renderShop(<ShopDetailPage id="s1" />);
    const danger = await screen.findByRole("region", { name: "Zona berbahaya" });
    expect(danger.nextElementSibling).toBeNull();
  });

  it("shows the shop and its subscription", async () => {
    renderShop(<ShopDetailPage id="s1" />);
    expect(await screen.findByRole("heading", { name: "Toko Contoh" })).toBeInTheDocument();
    expect(screen.getByText("toko-contoh · Organisasi org-1")).toBeInTheDocument();
    const sub = await card();
    expect(await within(sub).findByText("Omza Mulai")).toBeInTheDocument();
    expect(within(sub).getByText("Uji coba")).toBeInTheDocument();
    expect(within(sub).getByText("15 Jan 2027")).toBeInTheDocument();
    expect(within(sub).getByText("3 %")).toBeInTheDocument();
  });

  it("says in the header why the shop is closed", async () => {
    actions.getPlatformShopAction.mockResolvedValue({
      ...SETTINGS,
      status: "suspended",
      suspended_reason: "operator",
    });
    renderShop(<ShopDetailPage id="s1" />);
    expect(await screen.findByText("Nonaktif — operator")).toBeInTheDocument();
  });

  it("shows a fee override against the plan's rate", async () => {
    actions.getSubscriptionAction.mockResolvedValue(OVERRIDE);
    renderShop(<ShopDetailPage id="s1" />);
    expect(await within(await card()).findByText("1,5 % (khusus; paket 3 %)")).toBeInTheDocument();
  });

  it("says when the shop is unknown", async () => {
    actions.getPlatformShopAction.mockResolvedValue(null);
    renderShop(<ShopDetailPage id="nope" />);
    expect(await screen.findByText("Toko tidak ditemukan")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Kembali ke daftar toko/ })).toHaveAttribute(
      "href",
      "/platform/toko"
    );
  });

  it("offers to start a subscription when there is none", async () => {
    actions.getSubscriptionAction.mockResolvedValue(null);
    renderShop(<ShopDetailPage id="s1" />);
    const sub = await card();
    expect(await within(sub).findByText("Belum ada langganan")).toBeInTheDocument();
    expect(within(sub).getByRole("button", { name: "Mulai langganan" })).toBeInTheDocument();
    expect(within(sub).queryByRole("button", { name: "Aktifkan" })).not.toBeInTheDocument();
    expect(within(sub).queryByRole("button", { name: "Ubah fee mall" })).not.toBeInTheDocument();
  });

  it("changes the plan with no override", async () => {
    actions.startSubscriptionAction.mockResolvedValue(ok({ ...SUBSCRIPTION, plan_code: "tumbuh" }));
    renderShop(<ShopDetailPage id="s1" />);
    await user().click(await within(await card()).findByRole("button", { name: "Ganti paket" }));
    const dialog = within(await screen.findByRole("dialog"));
    await user().click(dialog.getByRole("combobox", { name: /^paket/i }));
    await user().click(await screen.findByRole("option", { name: /Omza Tumbuh/ }));
    await user().click(dialog.getByRole("combobox", { name: /status/i }));
    await user().click(await screen.findByRole("option", { name: "Aktif" }));
    await user().click(dialog.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.startSubscriptionAction).toHaveBeenCalledWith("s1", {
        plan_code: "tumbuh",
        status: "active",
        mall_fee_bps_override: null,
        agreed_monthly_price: 399000,
        agreed_annual_price: null,
        agreed_setup_price: 500000,
      })
    );
    await waitForModalClosed();
    expect(await screen.findByText("Paket disimpan")).toBeInTheDocument();
    await waitFor(() => expect(actions.getSubscriptionAction.mock.calls.length).toBeGreaterThan(1));
  });

  it("keeps an active shop active and its negotiated fee when only the plan changes", async () => {
    actions.getSubscriptionAction.mockResolvedValue({ ...OVERRIDE, status: "active" });
    actions.startSubscriptionAction.mockResolvedValue(ok({ ...OVERRIDE, plan_code: "tumbuh" }));
    renderShop(<ShopDetailPage id="s1" />);
    await user().click(await within(await card()).findByRole("button", { name: "Ganti paket" }));
    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.getByRole("textbox", { name: /fee mall khusus/i })).toHaveValue("1,5");
    await user().click(dialog.getByRole("combobox", { name: /^paket/i }));
    await user().click(await screen.findByRole("option", { name: /Omza Tumbuh/ }));
    await user().click(dialog.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.startSubscriptionAction).toHaveBeenCalledWith("s1", {
        plan_code: "tumbuh",
        status: "active",
        mall_fee_bps_override: 150,
        agreed_monthly_price: 399000,
        agreed_annual_price: null,
        agreed_setup_price: 500000,
      })
    );
  });

  it("shows the agreed prices on the card", async () => {
    renderShop(<ShopDetailPage id="s1" />);
    const sub = await card();
    expect(await within(sub).findByText("Rp 179.000")).toBeInTheDocument();
    expect(within(sub).getByText("Rp 1.790.000")).toBeInTheDocument();
    expect(within(sub).getByText("Rp 750.000")).toBeInTheDocument();
  });

  it("prefills the current agreed prices, the chosen plan's, and the agreed ones again", async () => {
    renderShop(<ShopDetailPage id="s1" />);
    await user().click(await within(await card()).findByRole("button", { name: "Ganti paket" }));
    const dialog = within(await screen.findByRole("dialog"));
    const prices = () =>
      ["bulanan", "tahunan", "setup"].map(
        (name) =>
          (
            dialog.getByRole("textbox", {
              name: new RegExp(`${name}.*disepakati`, "i"),
            }) as HTMLInputElement
          ).value
      );
    expect(prices()).toEqual(["179.000", "1.790.000", "750.000"]);
    await user().click(dialog.getByRole("combobox", { name: /^paket/i }));
    await user().click(await screen.findByRole("option", { name: /Omza Tumbuh/ }));
    expect(prices()).toEqual(["399.000", "", "500.000"]);
    await user().click(dialog.getByRole("combobox", { name: /^paket/i }));
    await user().click(await screen.findByRole("option", { name: /Omza Mulai/ }));
    expect(prices()).toEqual(["179.000", "1.790.000", "750.000"]);
    expect(dialog.queryByRole("combobox", { name: /siklus|tagihan/i })).not.toBeInTheDocument();
  });

  it("keeps the chosen plan's prices through a background refetch", async () => {
    actions.listPlansAction.mockResolvedValue([PLANS[0], { ...PLANS[1], setup_price: 750000 }]);
    const { qc } = renderShop(<ShopDetailPage id="s1" />);
    await user().click(await within(await card()).findByRole("button", { name: "Ganti paket" }));
    const dialog = within(await screen.findByRole("dialog"));
    await user().click(dialog.getByRole("combobox", { name: /^paket/i }));
    await user().click(await screen.findByRole("option", { name: /Omza Tumbuh/ }));
    actions.getSubscriptionAction.mockResolvedValue({
      ...SUBSCRIPTION,
      agreed_setup_price: 800000,
    });
    actions.listPlansAction.mockResolvedValue([PLANS[0], { ...PLANS[1], setup_price: 900000 }]);
    await qc.invalidateQueries();
    expect(await screen.findByText("Rp 800.000")).toBeInTheDocument();
    expect(dialog.getByRole("textbox", { name: "Biaya setup disepakati" })).toHaveValue("750.000");
  });

  const openPlanModal = async () => {
    renderShop(<ShopDetailPage id="s1" />);
    await user().click(await within(await card()).findByRole("button", { name: "Ganti paket" }));
    return within(await screen.findByRole("dialog"));
  };

  it("keeps the shop's own plan when it is off sale, and no other one off sale", async () => {
    actions.listPlansAction.mockResolvedValue([
      { ...PLANS[0], active: false },
      PLANS[1],
      { ...PLANS[1], code: "multichannel", name: "Omza Multi-channel", active: false },
    ]);
    const dialog = await openPlanModal();
    await user().click(dialog.getByRole("combobox", { name: /^paket/i }));
    const options = (await screen.findAllByRole("option")).map((o) => o.textContent);
    expect(options).toEqual([
      expect.stringMatching(/^Omza Mulai \(tidak dijual\) · /),
      expect.stringMatching(/^Omza Tumbuh(?!.*tidak dijual)/),
    ]);
  });

  const SETUP_NOTE = /Setup hanya ditagih di bulan aktivasi pertama/;

  it("says the setup price is not billed again once the shop was activated", async () => {
    actions.getSubscriptionAction.mockResolvedValue({
      ...SUBSCRIPTION,
      status: "cancelled",
      activated_at: "2026-12-16T04:00:00.000Z",
    });
    renderShop(<ShopDetailPage id="s1" />);
    await user().click(
      await within(await card()).findByRole("button", { name: "Mulai langganan" })
    );
    expect(within(await screen.findByRole("dialog")).getByText(SETUP_NOTE)).toBeInTheDocument();
  });

  it("says nothing about the setup of a shop never activated, and warns about drafts", async () => {
    const dialog = await openPlanModal();
    expect(dialog.queryByText(SETUP_NOTE)).not.toBeInTheDocument();
    expect(
      dialog.getByText(/Draf tagihan yang belum diterbitkan.*terbitkan dulu/)
    ).toBeInTheDocument();
  });

  it("shows that the chosen plan stopped being sold", async () => {
    actions.startSubscriptionAction.mockResolvedValue(fail("Paket ini sudah tidak dijual"));
    const dialog = await openPlanModal();
    await user().click(dialog.getByRole("combobox", { name: /^paket/i }));
    await user().click(await screen.findByRole("option", { name: /Omza Tumbuh/ }));
    await user().click(dialog.getByRole("button", { name: "Simpan" }));
    expect(await screen.findByText("Paket ini sudah tidak dijual")).toBeInTheDocument();
    await waitFor(() => expect(actions.listPlansAction.mock.calls.length).toBeGreaterThan(1));
  });

  it("sends the agreed prices the operator typed", async () => {
    actions.startSubscriptionAction.mockResolvedValue(ok(SUBSCRIPTION));
    renderShop(<ShopDetailPage id="s1" />);
    await user().click(await within(await card()).findByRole("button", { name: "Ganti paket" }));
    const dialog = within(await screen.findByRole("dialog"));
    const monthly = dialog.getByRole("textbox", { name: "Harga bulanan disepakati" });
    await user().clear(monthly);
    await user().type(monthly, "150000");
    await user().click(dialog.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.startSubscriptionAction).toHaveBeenCalledWith("s1", {
        plan_code: "mulai",
        status: "trial",
        mall_fee_bps_override: null,
        agreed_monthly_price: 150000,
        agreed_annual_price: 1790000,
        agreed_setup_price: 750000,
      })
    );
  });

  it("works with an older API that has no agreed prices", async () => {
    const {
      agreed_monthly_price: _m,
      agreed_annual_price: _a,
      agreed_setup_price: _s,
      ...old
    } = SUBSCRIPTION;
    actions.getSubscriptionAction.mockResolvedValue(old);
    renderShop(<ShopDetailPage id="s1" />);
    const sub = await card();
    await within(sub).findByText("Omza Mulai");
    expect(within(sub).queryByText(/disepakati/)).not.toBeInTheDocument();
    await user().click(within(sub).getByRole("button", { name: "Ganti paket" }));
    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.getByRole("textbox", { name: "Harga bulanan disepakati" })).toHaveValue(
      "199.000"
    );
  });

  it("activates a trial", async () => {
    actions.changeSubscriptionAction.mockResolvedValue(ok({ ...SUBSCRIPTION, status: "active" }));
    renderShop(<ShopDetailPage id="s1" />);
    await user().click(await within(await card()).findByRole("button", { name: "Aktifkan" }));
    await waitFor(() =>
      expect(actions.changeSubscriptionAction).toHaveBeenCalledWith("s1", { status: "active" })
    );
  });

  it("hides Aktifkan for an active subscription", async () => {
    actions.getSubscriptionAction.mockResolvedValue({ ...SUBSCRIPTION, status: "active" });
    renderShop(<ShopDetailPage id="s1" />);
    const sub = await card();
    await within(sub).findByText("Aktif");
    expect(within(sub).queryByRole("button", { name: "Aktifkan" })).not.toBeInTheDocument();
  });

  it("shows a shop being prepared without a period end or Aktifkan", async () => {
    actions.getSubscriptionAction.mockResolvedValue({ ...SUBSCRIPTION, status: "setup" });
    renderShop(<ShopDetailPage id="s1" />);
    const sub = await card();
    expect(await within(sub).findByText("Penyiapan")).toBeInTheDocument();
    expect(within(sub).queryByText("Periode berakhir")).not.toBeInTheDocument();
    expect(within(sub).queryByText("15 Jan 2027")).not.toBeInTheDocument();
    expect(within(sub).queryByRole("button", { name: "Aktifkan" })).not.toBeInTheDocument();
    expect(within(sub).getByRole("button", { name: "Batalkan langganan" })).toBeInTheDocument();
  });

  it("changes the plan of a shop being prepared without asking to activate it", async () => {
    actions.getSubscriptionAction.mockResolvedValue({ ...SUBSCRIPTION, status: "setup" });
    actions.startSubscriptionAction.mockResolvedValue(ok(SUBSCRIPTION));
    const dialog = await openPlanModal();
    await user().click(dialog.getByRole("combobox", { name: /status/i }));
    expect((await screen.findAllByRole("option")).map((o) => o.textContent)).toEqual([
      "Penyiapan (uji coba mulai saat toko dibuka)",
    ]);
    await user().keyboard("{Escape}");
    const monthly = dialog.getByRole("textbox", { name: "Harga bulanan disepakati" });
    await user().clear(monthly);
    await user().type(monthly, "150000");
    await user().click(dialog.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.startSubscriptionAction).toHaveBeenCalledWith(
        "s1",
        expect.objectContaining({ status: "trial" })
      )
    );
  });

  it("cancels after confirming", async () => {
    actions.changeSubscriptionAction.mockResolvedValue(
      ok({ ...SUBSCRIPTION, status: "cancelled" })
    );
    renderShop(<ShopDetailPage id="s1" />);
    await user().click(
      await within(await card()).findByRole("button", { name: "Batalkan langganan" })
    );
    const dialog = within(await screen.findByRole("dialog"));
    expect(actions.changeSubscriptionAction).not.toHaveBeenCalled();
    await user().click(dialog.getByRole("button", { name: "Batalkan langganan" }));
    await waitFor(() =>
      expect(actions.changeSubscriptionAction).toHaveBeenCalledWith("s1", { status: "cancelled" })
    );
  });

  it("sets the fee override", async () => {
    actions.getSubscriptionAction.mockResolvedValue(OVERRIDE);
    actions.changeSubscriptionAction.mockResolvedValue(ok(SUBSCRIPTION));
    renderShop(<ShopDetailPage id="s1" />);
    await user().click(await within(await card()).findByRole("button", { name: "Ubah fee mall" }));
    const dialog = within(await screen.findByRole("dialog"));
    const input = dialog.getByRole("textbox", { name: "Fee mall khusus (%)" });
    expect(input).toHaveValue("1,5");
    expect(dialog.getByText("Kosongkan untuk ikuti paket (3 %).")).toBeInTheDocument();
    await user().clear(input);
    await user().type(input, "2");
    await user().click(dialog.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.changeSubscriptionAction).toHaveBeenCalledWith("s1", {
        mall_fee_bps_override: 200,
      })
    );
  });

  it("clears the fee override back to the plan with an explicit null", async () => {
    actions.getSubscriptionAction.mockResolvedValue(OVERRIDE);
    actions.changeSubscriptionAction.mockResolvedValue(ok(SUBSCRIPTION));
    renderShop(<ShopDetailPage id="s1" />);
    await user().click(await within(await card()).findByRole("button", { name: "Ubah fee mall" }));
    const dialog = within(await screen.findByRole("dialog"));
    await user().clear(dialog.getByRole("textbox", { name: "Fee mall khusus (%)" }));
    await user().click(dialog.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.changeSubscriptionAction).toHaveBeenCalledWith("s1", {
        mall_fee_bps_override: null,
      })
    );
  });

  it("refuses a bad fee", async () => {
    renderShop(<ShopDetailPage id="s1" />);
    await user().click(await within(await card()).findByRole("button", { name: "Ubah fee mall" }));
    const dialog = within(await screen.findByRole("dialog"));
    await user().type(dialog.getByRole("textbox", { name: "Fee mall khusus (%)" }), "101");
    expect(await dialog.findByText("Fee 0–100 %, maksimal 2 desimal")).toBeInTheDocument();
    expect(dialog.getByRole("button", { name: "Simpan" })).toBeDisabled();
  });
});

describe("ShopDetailPage — mode uji", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.getPlatformShopAction.mockResolvedValue(SETTINGS);
    actions.getSubscriptionAction.mockResolvedValue(SUBSCRIPTION);
    actions.listPlansAction.mockResolvedValue(PLANS);
    actions.getPlatformLocationAction.mockResolvedValue(EMPTY_LOCATION);
  });

  it("turns mode uji on and shows it", async () => {
    actions.setPlatformSandboxAction.mockResolvedValue(ok({ ...SETTINGS, is_sandbox: true }));
    renderShop(<ShopDetailPage id="s1" />);
    const region = await screen.findByRole("region", { name: "Mode uji" });
    const toggle = within(region).getByRole("switch", { name: "Toko ini mode uji" });
    expect(toggle).not.toBeChecked();
    expect(within(region).getByText(/Tidak tampil di mall/)).toBeInTheDocument();
    await user().click(toggle);
    expect(actions.setPlatformSandboxAction).toHaveBeenCalledWith("s1", true);
    await waitFor(() => expect(toggle).toBeChecked());
  });

  it("keeps what only the detail knows after mode uji changes", async () => {
    actions.getPlatformShopAction.mockResolvedValue({ ...SETTINGS, has_transactions: true });
    actions.setPlatformSandboxAction.mockResolvedValue(ok({ ...SETTINGS, is_sandbox: true }));
    const { qc } = renderShop(<ShopDetailPage id="s1" />);
    const region = await screen.findByRole("region", { name: "Mode uji" });
    await user().click(within(region).getByRole("switch", { name: "Toko ini mode uji" }));
    await waitFor(() =>
      expect(qc.getQueryData(["shop", "s1", "platform-shops", "detail", "s1"])).toMatchObject({
        is_sandbox: true,
        has_transactions: true,
      })
    );
  });

  it("turns it off again", async () => {
    actions.getPlatformShopAction.mockResolvedValue({ ...SETTINGS, is_sandbox: true });
    actions.setPlatformSandboxAction.mockResolvedValue(ok(SETTINGS));
    renderShop(<ShopDetailPage id="s1" />);
    const region = await screen.findByRole("region", { name: "Mode uji" });
    const toggle = within(region).getByRole("switch", { name: "Toko ini mode uji" });
    expect(toggle).toBeChecked();
    await user().click(toggle);
    expect(actions.setPlatformSandboxAction).toHaveBeenCalledWith("s1", false);
    await waitFor(() => expect(toggle).not.toBeChecked());
  });

  it("keeps the switch as it was when the API refuses", async () => {
    actions.setPlatformSandboxAction.mockResolvedValue(fail("Gagal"));
    renderShop(<ShopDetailPage id="s1" />);
    const region = await screen.findByRole("region", { name: "Mode uji" });
    const toggle = within(region).getByRole("switch", { name: "Toko ini mode uji" });
    await user().click(toggle);
    await waitFor(() => expect(actions.setPlatformSandboxAction).toHaveBeenCalled());
    expect(toggle).not.toBeChecked();
  });
});

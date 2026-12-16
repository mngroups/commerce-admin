import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { OPEN_PLAN, SHOP_PLAN } from "@/test-utils/fixtures/plan";
import { VOUCHER } from "@/test-utils/fixtures/voucher";
import { waitForModalClosed } from "@/test-utils/modal";
import { fail, ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

const actions = {
  listVouchersAction: vi.fn(),
  createVoucherAction: vi.fn(),
  updateVoucherAction: vi.fn(),
};
vi.mock("../../actions/vouchers.actions", () => actions);
const getShopPlanAction = vi.fn();
vi.mock("@/features/plan/actions/plan.actions", () => ({
  getShopPlanAction,
  getStaffUsageAction: vi.fn(),
}));
let mobile = false;
vi.mock("@mono/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mono/hooks")>()),
  useIsMobile: () => mobile,
}));

const { VouchersPage } = await import("../vouchers-page");

const user = () => userEvent.setup({ pointerEventsCheck: 0 });
const LOCK = "Voucher tidak termasuk paket Omza Mulai. Tersedia di paket Omza Tumbuh.";
const CONFIRM =
  "Akhiri voucher HEMAT10? Pembeli tidak bisa memakainya lagi. Voucher tidak bisa diaktifkan kembali di paket ini.";

describe("vouchers on a plan without them", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-15T04:00:00Z"));
    mobile = false;
    sessionStorage.clear();
    window.history.replaceState(null, "", "/voucher");
    getShopPlanAction.mockResolvedValue(SHOP_PLAN);
    actions.updateVoucherAction.mockResolvedValue(ok({ ...VOUCHER, active: false }));
    actions.listVouchersAction.mockResolvedValue({
      items: [
        VOUCHER,
        { ...VOUCHER, id: "vc2", code: "SOON", starts_at: "2026-12-20T00:00:00.000Z" },
        { ...VOUCHER, id: "vc3", code: "OFF", active: false },
        { ...VOUCHER, id: "vc4", code: "OLD", ends_at: "2026-12-14T15:59:59.999Z" },
      ],
      total: 4,
    });
  });
  afterEach(() => vi.useRealTimers());

  it("says why, and that old vouchers go on; a new one cannot be made", async () => {
    renderShop(<VouchersPage />);
    const note = await screen.findByRole("note");
    expect(within(note).getByText(LOCK)).toBeInTheDocument();
    expect(within(note).getByText("Voucher lama tetap berlaku sampai habis.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Voucher baru" })).toBeDisabled();
  });

  it.each([false, true])("lets only live vouchers be ended (mobile: %s)", async (isMobile) => {
    mobile = isMobile;
    renderShop(<VouchersPage />);
    await screen.findByRole("note");
    expect(await screen.findByRole("button", { name: "Akhiri HEMAT10" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Akhiri SOON" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^Akhiri/ })).toHaveLength(2);
    expect(screen.queryByRole("button", { name: /^Ubah/ })).not.toBeInTheDocument();
  });

  it("ends a voucher after a confirmation, and nothing else", async () => {
    renderShop(<VouchersPage />);
    await user().click(await screen.findByRole("button", { name: "Akhiri HEMAT10" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(CONFIRM)).toBeInTheDocument();
    await user().click(within(dialog).getByRole("button", { name: "Batal" }));
    await waitForModalClosed();
    expect(actions.updateVoucherAction).not.toHaveBeenCalled();

    await user().click(await screen.findByRole("button", { name: "Akhiri HEMAT10", hidden: true }));
    const again = await screen.findByRole("dialog");
    await user().click(within(again).getByRole("button", { name: "Akhiri voucher" }));
    await waitFor(() =>
      expect(actions.updateVoucherAction).toHaveBeenCalledWith("vc1", { active: false })
    );
    expect(await screen.findByText("Voucher diakhiri")).toBeInTheDocument();
    await waitForModalClosed();
  });

  it("keeps the question open when the API refuses", async () => {
    actions.updateVoucherAction.mockResolvedValue(fail("Voucher tidak ditemukan", 404));
    renderShop(<VouchersPage />);
    await user().click(await screen.findByRole("button", { name: "Akhiri HEMAT10" }));
    const dialog = await screen.findByRole("dialog");
    await user().click(within(dialog).getByRole("button", { name: "Akhiri voucher" }));
    expect(await screen.findByText("Voucher tidak ditemukan")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it.each(["?modal=create", "?modal=edit&target=vc1", "?modal=end&target=vc4"])(
    "opens no form from the address %s",
    async (search) => {
      window.history.replaceState(null, "", `/voucher${search}`);
      renderShop(<VouchersPage />);
      await screen.findByRole("note", { hidden: true });
      await waitForModalClosed();
      expect(screen.getAllByText("HEMAT10")[0]).toBeInTheDocument();
    }
  );

  it.each([
    ["the plan has vouchers", () => getShopPlanAction.mockResolvedValue(OPEN_PLAN)],
    ["the plan does not load", () => getShopPlanAction.mockRejectedValue(new Error("x"))],
  ])("is as always when %s", async (_name, arrange) => {
    arrange();
    renderShop(<VouchersPage />);
    expect(await screen.findByRole("button", { name: "Ubah HEMAT10" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Voucher baru" })).toBeEnabled();
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Akhiri/ })).not.toBeInTheDocument();
  });
});

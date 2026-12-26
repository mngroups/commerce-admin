import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SUBSCRIPTION } from "@/test-utils/fixtures/plan";
import { PLATFORM_SHOP } from "@/test-utils/fixtures/shop";
import { waitForModalClosed } from "@/test-utils/modal";
import { fail, ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

import type { PlatformShop } from "../../schema";

const actions = {
  getPlatformShopAction: vi.fn(),
  getSubscriptionAction: vi.fn(),
  setPlatformShopStatusAction: vi.fn(),
  startSubscriptionAction: vi.fn(),
};
vi.mock("../../actions/platform-shops.actions", () => actions);

const { DangerZoneCard } = await import("../danger-zone-card");
const { usePlatformShop, useStartSubscription, useSubscription } = await import(
  "../../hooks/use-platform-shop"
);

const user = () => userEvent.setup({ pointerEventsCheck: 0 });
const closed = (reason: "operator" | "overdue" | "ended"): PlatformShop => ({
  ...PLATFORM_SHOP,
  status: "suspended",
  suspended_reason: reason,
  suspended_at: "2026-12-20T00:00:00.000Z",
});
const HAS_TRANSACTIONS =
  "Toko ini sudah punya transaksi, jadi tidak bisa dihapus. Nonaktifkan saja.";
const DEACTIVATE_COPY =
  "Etalase toko “Toko Contoh” langsung tidak bisa dibuka pembeli. MN berhenti menagih mulai hari ini; hari yang sudah berjalan tetap ditagih. Penjual masih bisa masuk dan melihat riwayat. Pembeli yang pesanannya masih berjalan juga tidak bisa membuka halaman pesanannya.";
const ACTIVATE_COPY =
  "Etalase toko “Toko Contoh” bisa dibuka lagi dan tagihan berjalan lagi mulai hari ini.";
const ACTIVATE_OVERDUE_COPY =
  "Etalase toko “Toko Contoh” bisa dibuka pembeli lagi. Tagihan yang belum dibayar tetap berlaku, dan toko belum tampil di mall selama langganannya masih menunggak.";

const card = () => screen.findByRole("region", { name: "Zona berbahaya" });
const names = (region: HTMLElement) =>
  within(region)
    .getAllByRole("button")
    .map((button) => button.textContent);

/** The card as the detail page mounts it: the shop comes from the detail query. */
function Harness() {
  const { data } = usePlatformShop("s1");
  return data ? <DangerZoneCard shop={data} /> : null;
}

describe("DangerZoneCard", () => {
  beforeEach(() => vi.clearAllMocks());

  it.each([
    ["an open shop", PLATFORM_SHOP, ["Nonaktifkan toko", "Hapus toko"]],
    ["a shop an operator closed", closed("operator"), ["Aktifkan kembali", "Hapus toko"]],
    [
      "a shop closed for not paying",
      closed("overdue"),
      ["Aktifkan kembali", "Nonaktifkan (berhenti ditagih)", "Hapus toko"],
    ],
  ])("offers the right buttons for %s", async (_name, shop, buttons) => {
    renderShop(<DangerZoneCard shop={shop} />);
    expect(names(await card())).toEqual(buttons);
    expect(screen.getByRole("button", { name: "Hapus toko" })).toBeEnabled();
    expect(screen.queryByText(HAS_TRANSACTIONS)).not.toBeInTheDocument();
  });

  it("offers no reopen for a shop whose subscription ended, and says what opens it", async () => {
    renderShop(<DangerZoneCard shop={closed("ended")} />);
    const region = await card();
    expect(names(region)).toEqual(["Hapus toko"]);
    expect(
      within(region).getByText("Mulai langganan baru untuk membuka toko ini.")
    ).toBeInTheDocument();
  });

  it("reads the shop again after a new subscription, which may reopen it", async () => {
    actions.getPlatformShopAction
      .mockResolvedValueOnce(closed("ended"))
      .mockResolvedValue(PLATFORM_SHOP);
    actions.startSubscriptionAction.mockResolvedValue(ok(SUBSCRIPTION));
    function Starting() {
      const start = useStartSubscription("s1");
      return (
        <>
          <button
            type="button"
            onClick={() =>
              start.mutate({ plan_code: "mulai", status: "active", mall_fee_bps_override: null })
            }
          >
            mulai
          </button>
          <Harness />
        </>
      );
    }
    renderShop(<Starting />);
    await screen.findByText("Mulai langganan baru untuk membuka toko ini.");
    await user().click(screen.getByRole("button", { name: "mulai" }));
    expect(await screen.findByRole("button", { name: "Nonaktifkan toko" })).toBeInTheDocument();
  });

  it("does not let a shop with transactions be deleted, and says why", async () => {
    renderShop(<DangerZoneCard shop={{ ...PLATFORM_SHOP, has_transactions: true }} />);
    const remove = within(await card()).getByRole("button", { name: "Hapus toko" });
    expect(remove).toBeDisabled();
    expect(remove).toHaveAccessibleDescription(HAS_TRANSACTIONS);
  });

  it.each([
    ["the showcase shop", false],
    ["the showcase shop, even one with transactions", true],
  ])("does not let %s be deleted, and says why", async (_name, has_transactions) => {
    renderShop(<DangerZoneCard shop={{ ...PLATFORM_SHOP, is_demo: true, has_transactions }} />);
    const region = await card();
    const remove = within(region).getByRole("button", { name: "Hapus toko" });
    expect(remove).toBeDisabled();
    expect(remove).toHaveAccessibleDescription("Toko etalase tidak bisa dihapus");
    expect(screen.queryByText(HAS_TRANSACTIONS)).not.toBeInTheDocument();
    expect(within(region).getByRole("button", { name: "Nonaktifkan toko" })).toBeEnabled();
  });

  it("marks the list stale and reads the subscription again after a status change", async () => {
    actions.getSubscriptionAction.mockResolvedValue(null);
    actions.setPlatformShopStatusAction.mockResolvedValue(ok(closed("operator")));
    function Subscribed() {
      useSubscription("s1");
      return <DangerZoneCard shop={PLATFORM_SHOP} />;
    }
    const { qc } = renderShop(<Subscribed />);
    const list = ["shop", "s1", "platform-shops", { page: 1 }];
    qc.setQueryData(list, { items: [], total: 0 });
    await waitFor(() => expect(actions.getSubscriptionAction).toHaveBeenCalledTimes(1));
    await user().click(await screen.findByRole("button", { name: "Nonaktifkan toko" }));
    const dialog = within(await screen.findByRole("dialog"));
    await user().click(dialog.getByRole("button", { name: "Nonaktifkan" }));
    await waitFor(() => expect(actions.getSubscriptionAction).toHaveBeenCalledTimes(2));
    expect(qc.getQueryState(list)?.isInvalidated).toBe(true);
  });

  it.each([404, 409])("reads the shop again when the API answers %i", async (status) => {
    actions.getPlatformShopAction.mockResolvedValue(PLATFORM_SHOP);
    actions.setPlatformShopStatusAction.mockResolvedValue(fail("Ditolak", status));
    renderShop(<Harness />);
    await user().click(await screen.findByRole("button", { name: "Nonaktifkan toko" }));
    const dialog = within(await screen.findByRole("dialog"));
    await user().click(dialog.getByRole("button", { name: "Nonaktifkan" }));
    await waitFor(() => expect(actions.getPlatformShopAction).toHaveBeenCalledTimes(2));
  });

  it("closes an open shop after confirming, and shows its new state", async () => {
    actions.getPlatformShopAction.mockResolvedValue(PLATFORM_SHOP);
    actions.setPlatformShopStatusAction.mockResolvedValue(ok(closed("operator")));
    renderShop(<Harness />);
    await user().click(await screen.findByRole("button", { name: "Nonaktifkan toko" }));
    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.getByText(DEACTIVATE_COPY)).toBeInTheDocument();
    expect(actions.setPlatformShopStatusAction).not.toHaveBeenCalled();
    await user().click(dialog.getByRole("button", { name: "Nonaktifkan" }));
    expect(await screen.findByText("Toko dinonaktifkan")).toBeInTheDocument();
    expect(actions.setPlatformShopStatusAction).toHaveBeenCalledWith("s1", "suspended");
    await waitForModalClosed();
    expect(
      await screen.findByRole("button", { name: "Aktifkan kembali", hidden: true })
    ).toBeInTheDocument();
  });

  it.each([
    ["an operator", "operator", ACTIVATE_COPY],
    ["the overdue rules", "overdue", ACTIVATE_OVERDUE_COPY],
  ] as const)("reopens a shop closed by %s, saying what follows", async (_by, reason, copy) => {
    actions.setPlatformShopStatusAction.mockResolvedValue(ok(PLATFORM_SHOP));
    renderShop(<DangerZoneCard shop={closed(reason)} />);
    await user().click(await screen.findByRole("button", { name: "Aktifkan kembali" }));
    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.getByText(copy)).toBeInTheDocument();
    await user().click(dialog.getByRole("button", { name: "Aktifkan" }));
    await waitFor(() =>
      expect(actions.setPlatformShopStatusAction).toHaveBeenCalledWith("s1", "active")
    );
    expect(await screen.findByText("Toko diaktifkan kembali")).toBeInTheDocument();
  });

  it("stops billing a shop closed for not paying", async () => {
    actions.setPlatformShopStatusAction.mockResolvedValue(ok(closed("operator")));
    renderShop(<DangerZoneCard shop={closed("overdue")} />);
    await user().click(
      await screen.findByRole("button", { name: "Nonaktifkan (berhenti ditagih)" })
    );
    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.getByText(DEACTIVATE_COPY)).toBeInTheDocument();
    await user().click(dialog.getByRole("button", { name: "Nonaktifkan" }));
    await waitFor(() =>
      expect(actions.setPlatformShopStatusAction).toHaveBeenCalledWith("s1", "suspended")
    );
  });

  it("keeps the dialog open with the API's message when refused", async () => {
    actions.setPlatformShopStatusAction.mockResolvedValue(fail("Toko tidak ditemukan", 404));
    renderShop(<DangerZoneCard shop={PLATFORM_SHOP} />);
    await user().click(await screen.findByRole("button", { name: "Nonaktifkan toko" }));
    const dialog = await screen.findByRole("dialog");
    await user().click(within(dialog).getByRole("button", { name: "Nonaktifkan" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Toko tidak ditemukan");
    expect(dialog).toHaveAttribute("data-state", "open");
    // A second look starts without the old refusal.
    await user().click(within(dialog).getByRole("button", { name: "Batal" }));
    await waitForModalClosed();
    await user().click(screen.getByRole("button", { name: "Nonaktifkan toko", hidden: true }));
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  });

  it("cannot be closed while saving", async () => {
    let resolve: (value: unknown) => void = () => {};
    actions.setPlatformShopStatusAction.mockReturnValue(new Promise((r) => (resolve = r)));
    renderShop(<DangerZoneCard shop={PLATFORM_SHOP} />);
    await user().click(await screen.findByRole("button", { name: "Nonaktifkan toko" }));
    const dialog = await screen.findByRole("dialog");
    await user().click(within(dialog).getByRole("button", { name: "Nonaktifkan" }));
    await waitFor(() => expect(actions.setPlatformShopStatusAction).toHaveBeenCalled());
    await user().click(within(dialog).getByRole("button", { name: "Tutup" }));
    expect(within(dialog).getByRole("button", { name: "Batal" })).toBeDisabled();
    expect(dialog).toHaveAttribute("data-state", "open");
    resolve(ok(closed("operator")));
    await waitForModalClosed();
  });
});

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { OPEN_PLAN, SHOP_PLAN } from "@/test-utils/fixtures/plan";
import { BUDI, CITRA, ME, ROLES } from "@/test-utils/fixtures/staff";
import { waitForModalClosed } from "@/test-utils/modal";
import { fail, ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

const actions = {
  listStaffAction: vi.fn(),
  listStaffRolesAction: vi.fn(),
  addStaffAction: vi.fn(),
  setStaffRolesAction: vi.fn(),
  setStaffActiveAction: vi.fn(),
  removeStaffAction: vi.fn(),
  resetStaffPasswordAction: vi.fn(),
};
vi.mock("../../actions/staff.actions", () => actions);
const plan = { getShopPlanAction: vi.fn(), getStaffUsageAction: vi.fn() };
vi.mock("@/features/plan/actions/plan.actions", () => plan);
let mobile = false;
vi.mock("@mono/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mono/hooks")>()),
  useIsMobile: () => mobile,
}));

const { StaffPage } = await import("../staff-page");

const user = () => userEvent.setup({ pointerEventsCheck: 0 });
const LOCK = "Batas 1 staf paket Omza Mulai sudah tercapai. Tersedia di paket Omza Tumbuh.";
const ONCE =
  "Password ini hanya tampil sekali. Berikan ke staf; mereka wajib menggantinya saat pertama masuk.";
const button = (name: string | RegExp) => screen.findByRole("button", { name });

async function openDetail(name: string) {
  renderShop(<StaffPage />);
  await user().click(await button(`Lihat detail ${name}`));
  return screen.findByRole("dialog");
}
/** Clicks an action in the detail modal and answers its confirmation. */
async function confirmAction(detail: HTMLElement, action: string, text: string) {
  await user().click(within(detail).getByRole("button", { name: action }));
  const question = await screen.findByText(text);
  const dialog = question.closest('[role="dialog"]') as HTMLElement;
  await user().click(within(dialog).getByRole("button", { name: action }));
}

describe("StaffPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mobile = false;
    sessionStorage.clear();
    window.history.replaceState(null, "", "/pengaturan/staf");
    actions.listStaffAction.mockResolvedValue([ME, BUDI, CITRA]);
    actions.listStaffRolesAction.mockResolvedValue(ROLES);
    plan.getShopPlanAction.mockResolvedValue(OPEN_PLAN);
    plan.getStaffUsageAction.mockResolvedValue({ max: 5, used: 2 });
  });

  it.each([false, true])("lists people with roles and status (mobile: %s)", async (isMobile) => {
    mobile = isMobile;
    renderShop(<StaffPage />);
    expect(await screen.findByText("budi@toko.id")).toBeInTheDocument();
    expect(screen.getByText("Budi")).toBeInTheDocument();
    expect(screen.getAllByText("Staf pesanan")).toHaveLength(2);
    expect(screen.getAllByText("Aktif")).toHaveLength(2);
    expect(screen.getByText("Nonaktif")).toBeInTheDocument();
    expect(await screen.findByText("Staf 2 / 5")).toBeInTheDocument();
    expect(screen.getByText("Kamu")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Lihat detail Ani" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lihat detail Budi" })).toBeInTheDocument();
    if (!isMobile) {
      expect(screen.getByRole("columnheader", { name: "Aksi" })).toBeInTheDocument();
    }
  });

  it("offers a retry when the list fails", async () => {
    actions.listStaffAction.mockRejectedValueOnce(new Error("down"));
    renderShop(<StaffPage />);
    await user().click(await button("Coba lagi"));
    expect(await screen.findByText("budi@toko.id")).toBeInTheDocument();
  });

  it("locks adding at the limit and names the plan with more", async () => {
    plan.getShopPlanAction.mockResolvedValue(SHOP_PLAN);
    plan.getStaffUsageAction.mockResolvedValue({ max: 1, used: 1 });
    renderShop(<StaffPage />);
    expect(await screen.findByText(LOCK)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tambah staf" })).toBeDisabled();
  });

  describe("adding", () => {
    const fill = async () => {
      renderShop(<StaffPage />);
      await user().click(await button("Tambah staf"));
      const dialog = within(await screen.findByRole("dialog"));
      const submit = dialog.getByRole("button", { name: "Tambah" });
      expect(submit).toBeDisabled();
      await user().type(dialog.getByRole("textbox", { name: "Email" }), "dewi@toko.id");
      await user().type(dialog.getByRole("textbox", { name: "Nama" }), "Dewi");
      expect(submit).toBeDisabled();
      await user().click(await dialog.findByRole("checkbox", { name: "Staf pesanan" }));
      await waitFor(() => expect(submit).toBeEnabled());
      await user().click(submit);
      return dialog;
    };

    it("shows a new account's password once, with a copy button", async () => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      actions.addStaffAction.mockResolvedValue(
        ok({
          member: { ...BUDI, name: "Dewi" },
          created: true,
          temporary_password: "Rahasia-1",
        })
      );
      await fill();
      expect(actions.addStaffAction).toHaveBeenCalledWith({
        email: "dewi@toko.id",
        name: "Dewi",
        role_ids: ["r-staff"],
      });
      expect(await screen.findByText("Rahasia-1")).toBeInTheDocument();
      expect(screen.getByText(ONCE)).toBeInTheDocument();
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText },
        configurable: true,
      });
      await userEvent.click(screen.getByRole("button", { name: "Salin password" }));
      expect(await screen.findByText("Password disalin")).toBeInTheDocument();
      await waitFor(() => expect(plan.getStaffUsageAction).toHaveBeenCalledTimes(2));

      await user().click(screen.getByRole("button", { name: "Selesai" }));
      await waitForModalClosed();
      expect(screen.queryByText("Rahasia-1")).not.toBeInTheDocument();
      expect(JSON.stringify(Object.entries(sessionStorage))).not.toContain("Rahasia-1");
      await user().click(screen.getByRole("button", { name: "Tambah staf", hidden: true }));
      const email = await screen.findByRole("textbox", { name: "Email" });
      expect(email).toHaveValue("");
    });

    it("keeps the password on screen when this was the last free place", async () => {
      plan.getShopPlanAction.mockResolvedValue(SHOP_PLAN);
      plan.getStaffUsageAction.mockResolvedValueOnce({ max: 2, used: 1 });
      plan.getStaffUsageAction.mockResolvedValue({ max: 2, used: 2 });
      actions.addStaffAction.mockResolvedValue(
        ok({ member: BUDI, created: true, temporary_password: "Rahasia-1" })
      );
      await fill();
      await waitFor(() => expect(plan.getStaffUsageAction).toHaveBeenCalledTimes(2));
      expect(await screen.findByText("Rahasia-1")).toBeInTheDocument();
    });

    it("says an existing account keeps its password", async () => {
      actions.addStaffAction.mockResolvedValue(ok({ member: BUDI, created: false }));
      await fill();
      expect(
        await screen.findByText(
          "Staf ditambahkan. Mereka masuk dengan password akun yang sudah ada."
        )
      ).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Salin password" })).not.toBeInTheDocument();
    });

    it("shows the API's refusal and keeps the form", async () => {
      actions.addStaffAction.mockResolvedValue(fail("Orang ini sudah menjadi staf", 409));
      const dialog = await fill();
      expect(await screen.findByText("Orang ini sudah menjadi staf")).toBeInTheDocument();
      expect(dialog.getByRole("textbox", { name: "Email" })).toHaveValue("dewi@toko.id");
    });
  });

  describe("detail", () => {
    it("saves changed roles, at least one", async () => {
      actions.setStaffRolesAction.mockResolvedValue(ok(BUDI));
      const detail = within(await openDetail("Budi"));
      const save = await detail.findByRole("button", { name: "Simpan peran" });
      const staff = await detail.findByRole("checkbox", {
        name: "Staf pesanan",
      });
      expect(staff).toBeChecked();
      expect(save).toBeDisabled();
      await user().click(staff);
      expect(save).toBeDisabled();
      await user().click(detail.getByRole("checkbox", { name: "Pemilik toko" }));
      await user().click(save);
      expect(actions.setStaffRolesAction).toHaveBeenCalledWith("u-budi", ["r-owner"]);
      expect(await screen.findByText("Peran disimpan")).toBeInTheDocument();
    });

    it("suspends after a confirmation", async () => {
      actions.setStaffActiveAction.mockResolvedValue(ok({ ...BUDI, active: false }));
      await confirmAction(
        await openDetail("Budi"),
        "Nonaktifkan",
        "Nonaktifkan Budi? Budi tidak bisa membuka toko ini sampai diaktifkan lagi."
      );
      expect(actions.setStaffActiveAction).toHaveBeenCalledWith("u-budi", false);
      expect(await screen.findByText("Akses dinonaktifkan")).toBeInTheDocument();
    });

    it("restores without asking, and shows a refusal at the limit", async () => {
      actions.setStaffActiveAction.mockResolvedValue(fail("Batas 5 staf sudah tercapai.", 403));
      const detail = within(await openDetail("Citra"));
      expect(detail.queryByRole("button", { name: "Nonaktifkan" })).not.toBeInTheDocument();
      expect(detail.queryByRole("button", { name: "Reset password" })).not.toBeInTheDocument();
      await user().click(detail.getByRole("button", { name: "Aktifkan" }));
      expect(actions.setStaffActiveAction).toHaveBeenCalledWith("u-citra", true);
      expect(await screen.findByText("Batas 5 staf sudah tercapai.")).toBeInTheDocument();
    });

    it("resets a password after a confirmation and forgets it on close", async () => {
      actions.resetStaffPasswordAction.mockResolvedValue(ok({ temporary_password: "Rahasia-9" }));
      await confirmAction(
        await openDetail("Budi"),
        "Reset password",
        "Reset password Budi? Password lamanya tidak berlaku lagi."
      );
      expect(await screen.findByText("Rahasia-9")).toBeInTheDocument();
      expect(screen.getByText(ONCE)).toBeInTheDocument();
      const open = screen
        .getAllByRole("dialog", { hidden: true })
        .find((d) => within(d).queryByText("Rahasia-9")) as HTMLElement;
      await user().click(
        within(open).getByRole("button", {
          name: /tutup|close/i,
          hidden: true,
        })
      );
      await waitForModalClosed();
      await user().click(screen.getByRole("button", { name: "Lihat detail Budi", hidden: true }));
      // Hidden: vaul leaves the answered question mounted over it in jsdom.
      expect(
        await screen.findByRole("button", { name: "Simpan peran", hidden: true })
      ).toBeInTheDocument();
      expect(screen.queryByText("Rahasia-9")).not.toBeInTheDocument();
    });

    it("removes after a confirmation and closes", async () => {
      actions.removeStaffAction.mockResolvedValue(ok({ user_id: "u-budi" }));
      await confirmAction(
        await openDetail("Budi"),
        "Keluarkan",
        "Keluarkan Budi dari toko? Akses Omza-nya dicabut. Akses ke aplikasi lain tidak berubah."
      );
      expect(actions.removeStaffAction).toHaveBeenCalledWith("u-budi");
      expect(await screen.findByText("Staf dikeluarkan")).toBeInTheDocument();
      await waitForModalClosed();
      await waitFor(() => expect(plan.getStaffUsageAction).toHaveBeenCalledTimes(2));
    });

    it("never opens for the user's own account", async () => {
      window.history.replaceState(null, "", "/pengaturan/staf?modal=detail&target=u-me");
      renderShop(<StaffPage />);
      await screen.findByText("budi@toko.id");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });
});

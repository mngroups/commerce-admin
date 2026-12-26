import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MULAI, MULTI, TUMBUH } from "@/test-utils/fixtures/platform-plans";
import { SETTINGS } from "@/test-utils/fixtures/shop";
import { waitForModalClosed } from "@/test-utils/modal";
import { fail, ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

const actions = {
  listPlatformShopsAction: vi.fn(),
  createPlatformShopAction: vi.fn(),
  listPlansAction: vi.fn(),
};
vi.mock("../../actions/platform-shops.actions", () => actions);
const orgActions = { listPlatformOrgsAction: vi.fn() };
vi.mock("../../actions/platform-orgs.actions", () => orgActions);
let mobile = false;
vi.mock("@mono/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mono/hooks")>()),
  useIsMobile: () => mobile,
}));

const { PlatformShopsPage } = await import("../platform-shops-page");

const ORG = "3f1c2a4e-8b7d-4c6a-9e5f-1a2b3c4d5e6f";
const user = () => userEvent.setup({ pointerEventsCheck: 0 });
const ORG_OPTION = "PT Contoh (pt-contoh)";
const ON_SALE = [{ ...MULTI, active: true }, TUMBUH, MULAI];

async function pick(dialog: HTMLElement, field: string, option: string) {
  await user().click(within(dialog).getByRole("combobox", { name: field }));
  await user().click(await screen.findByRole("option", { name: option }));
}

describe("PlatformShopsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mobile = false;
    sessionStorage.clear();
    window.history.replaceState(null, "", "/platform/toko");
    actions.listPlansAction.mockResolvedValue(ON_SALE);
    actions.listPlatformShopsAction.mockResolvedValue({ items: [SETTINGS], total: 1 });
    orgActions.listPlatformOrgsAction.mockResolvedValue({
      items: [{ id: ORG, name: "PT Contoh", slug: "pt-contoh" }],
    });
  });

  it("lists shops with a detail button", async () => {
    renderShop(<PlatformShopsPage />);
    const row = (await screen.findByText("Toko Contoh")).closest("tr") as HTMLElement;
    expect(within(row).getByText("toko-contoh")).toBeInTheDocument();
    expect(within(row).getByText("toko.contoh.id")).toBeInTheDocument();
    expect(within(row).getByText("org-1")).toBeInTheDocument();
    expect(within(row).getByText("Aktif")).toBeInTheDocument();
    expect(within(row).getByText("1 Des 2026")).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Aksi" })).toBeInTheDocument();
    expect(within(row).getByRole("link", { name: "Lihat detail Toko Contoh" })).toHaveAttribute(
      "href",
      "/platform/toko/s1"
    );
  });

  it("marks a shop in mode uji", async () => {
    actions.listPlatformShopsAction.mockResolvedValue({
      items: [{ ...SETTINGS, is_sandbox: true }],
      total: 1,
    });
    renderShop(<PlatformShopsPage />);
    const row = (await screen.findByText("Toko Contoh")).closest("tr") as HTMLElement;
    expect(within(row).getByText("Mode uji")).toBeInTheDocument();
  });

  it("says why a shop is closed", async () => {
    actions.listPlatformShopsAction.mockResolvedValue({
      items: [{ ...SETTINGS, status: "suspended", suspended_reason: "overdue" }],
      total: 1,
    });
    renderShop(<PlatformShopsPage />);
    const row = (await screen.findByText("Toko Contoh")).closest("tr") as HTMLElement;
    expect(within(row).getByText("Nonaktif — telat bayar")).toBeInTheDocument();
    expect(within(row).queryByText("Aktif")).not.toBeInTheDocument();
  });

  it("badges frozen and masa awal shops", async () => {
    actions.listPlatformShopsAction.mockResolvedValue({
      items: [
        { ...SETTINGS, in_trial: true },
        {
          ...SETTINGS,
          id: "s2",
          name: "Toko Beku",
          orders_frozen: { at: "2026-12-21T03:00:00.000Z", reason: "operator" },
        },
      ],
      total: 2,
    });
    renderShop(<PlatformShopsPage />);
    const first = (await screen.findByText("Toko Contoh")).closest("tr") as HTMLElement;
    expect(within(first).getByText("Masa awal")).toBeInTheDocument();
    expect(within(first).queryByText("Dibekukan")).not.toBeInTheDocument();
    const second = screen.getByText("Toko Beku").closest("tr") as HTMLElement;
    expect(within(second).getByText("Dibekukan")).toBeInTheDocument();
    expect(within(second).queryByText("Masa awal")).not.toBeInTheDocument();
  });

  it("creates a shop in the picked org, on the default plan", async () => {
    actions.createPlatformShopAction.mockResolvedValue(ok(SETTINGS));
    renderShop(<PlatformShopsPage />);
    await user().click(await screen.findByRole("button", { name: "Toko baru" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("combobox", { name: "Paket" })).toHaveTextContent("Omza Mulai");
    await pick(dialog, "Organisasi", ORG_OPTION);
    await user().type(within(dialog).getByRole("textbox", { name: "Slug" }), "TOKO");
    expect(
      await within(dialog).findByText("Slug 3–40 huruf kecil, angka, dan tanda -")
    ).toBeInTheDocument();
    const slug = within(dialog).getByRole("textbox", { name: "Slug" });
    await user().clear(slug);
    await user().type(slug, "toko-baru");
    await user().type(within(dialog).getByRole("textbox", { name: "Nama toko" }), "Toko Baru");
    await user().click(within(dialog).getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.createPlatformShopAction).toHaveBeenCalledWith({
        org_id: ORG,
        slug: "toko-baru",
        name: "Toko Baru",
        plan_code: "mulai",
      })
    );
    expect(await screen.findByText("Toko dibuat")).toBeInTheDocument();
    await waitForModalClosed();
  });

  it("creates a shop with a new owner and shows the password once", async () => {
    actions.createPlatformShopAction.mockResolvedValue(
      ok({ ...SETTINGS, owner_temporary_password: "Rahasia-123" })
    );
    renderShop(<PlatformShopsPage />);
    await user().click(await screen.findByRole("button", { name: "Toko baru" }));
    const dialog = await screen.findByRole("dialog");
    const type = (name: string, value: string) =>
      user().type(within(dialog).getByRole("textbox", { name }), value);
    await pick(dialog, "Organisasi", ORG_OPTION);
    await pick(dialog, "Paket", "Omza Multi-channel");
    await type("Slug", "toko-baru");
    await type("Nama toko", "Toko Baru");
    expect(
      within(dialog).getByText(
        "Kalau pemilik sudah punya toko lain, semua tokonya harus Multi-channel."
      )
    ).toBeInTheDocument();
    await type("Email pemilik (opsional)", "budi@klien.id");
    expect(
      await within(dialog).findByText("Nama pemilik wajib diisi jika email diisi")
    ).toBeInTheDocument();
    await type("Nama pemilik", "Budi");
    await user().click(within(dialog).getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.createPlatformShopAction).toHaveBeenCalledWith({
        org_id: ORG,
        slug: "toko-baru",
        name: "Toko Baru",
        plan_code: "multichannel",
        owner_email: "budi@klien.id",
        owner_name: "Budi",
      })
    );
    expect(await screen.findByText("Rahasia-123")).toBeInTheDocument();
    expect(screen.getByText("Password sementara Budi")).toBeInTheDocument();
    await user().click(screen.getByRole("button", { name: "Selesai" }));
    await waitForModalClosed();
    expect(screen.queryByText("Rahasia-123")).not.toBeInTheDocument();
  });

  it("cannot be closed while saving, so the password is not lost", async () => {
    let resolve: (value: unknown) => void = () => {};
    actions.createPlatformShopAction.mockReturnValue(new Promise((r) => (resolve = r)));
    renderShop(<PlatformShopsPage />);
    await user().click(await screen.findByRole("button", { name: "Toko baru" }));
    const dialog = await screen.findByRole("dialog");
    const type = (name: string, value: string) =>
      user().type(within(dialog).getByRole("textbox", { name }), value);
    await pick(dialog, "Organisasi", ORG_OPTION);
    await type("Slug", "toko-baru");
    await type("Nama toko", "Toko Baru");
    await type("Email pemilik (opsional)", "budi@klien.id");
    await type("Nama pemilik", "Budi");
    await user().click(within(dialog).getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(actions.createPlatformShopAction).toHaveBeenCalled());
    await user().click(within(dialog).getByRole("button", { name: "Tutup" }));
    expect(within(dialog).getByRole("button", { name: "Batal" })).toBeDisabled();
    expect(dialog).toHaveAttribute("data-state", "open");
    resolve(ok({ ...SETTINGS, owner_temporary_password: "Rahasia-123" }));
    expect(await screen.findByText("Rahasia-123")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toHaveAttribute("data-state", "open");
  });

  it("closes and refreshes when the shop was made but its owner was not", async () => {
    const { fail: failResult } = await import("@/test-utils/query");
    actions.createPlatformShopAction.mockResolvedValue({
      ...failResult("Toko dibuat, tetapi pemilik belum bisa ditambahkan: x", 502),
      error: {
        message: "Toko dibuat, tetapi pemilik belum bisa ditambahkan: x",
        status: 502,
        code: 502,
        requestId: null,
        data: { shop_id: "s9" },
      },
    });
    renderShop(<PlatformShopsPage />);
    await screen.findByText("Toko Contoh");
    await user().click(screen.getByRole("button", { name: "Toko baru" }));
    const dialog = await screen.findByRole("dialog");
    const type = (name: string, value: string) =>
      user().type(within(dialog).getByRole("textbox", { name }), value);
    await pick(dialog, "Organisasi", ORG_OPTION);
    await type("Slug", "toko-baru");
    await type("Nama toko", "Toko Baru");
    await type("Email pemilik (opsional)", "budi@klien.id");
    await type("Nama pemilik", "Budi");
    await user().click(within(dialog).getByRole("button", { name: "Simpan" }));
    expect(
      await screen.findByText(/Tambahkan pemilik lewat kartu Pemilik di detail toko itu/)
    ).toBeInTheDocument();
    await waitForModalClosed();
    await waitFor(() => expect(actions.listPlatformShopsAction).toHaveBeenCalledTimes(2));
  });

  async function openFilled() {
    renderShop(<PlatformShopsPage />);
    await user().click(await screen.findByRole("button", { name: "Toko baru" }));
    const dialog = await screen.findByRole("dialog");
    const type = (name: string, value: string) =>
      user().type(within(dialog).getByRole("textbox", { name }), value);
    await pick(dialog, "Organisasi", ORG_OPTION);
    await type("Slug", "toko-baru");
    await type("Nama toko", "Toko Baru");
    return dialog;
  }
  const simpan = (dialog: HTMLElement) => within(dialog).getByRole("button", { name: "Simpan" });

  it("offers only plans on sale and preselects the cheapest", async () => {
    actions.listPlansAction.mockResolvedValue([MULTI, TUMBUH, { ...MULAI, active: false }]);
    const dialog = await openFilled();
    const combo = within(dialog).getByRole("combobox", { name: "Paket" });
    expect(combo).toHaveTextContent("Omza Tumbuh");
    await user().click(combo);
    expect((await screen.findAllByRole("option")).map((o) => o.textContent)).toEqual([
      "Omza Tumbuh",
    ]);
  });

  it("offers no plan while the list loads", async () => {
    actions.listPlansAction.mockReturnValue(new Promise(() => {}));
    const dialog = await openFilled();
    expect(within(dialog).getByRole("combobox", { name: "Paket" })).not.toHaveTextContent("Mulai");
    expect(simpan(dialog)).toBeDisabled();
  });

  it("offers no plan when the list fails, and retries", async () => {
    actions.listPlansAction.mockRejectedValueOnce(new Error("down"));
    const dialog = await openFilled();
    expect(await within(dialog).findByText("Daftar paket tidak bisa dimuat")).toBeInTheDocument();
    expect(simpan(dialog)).toBeDisabled();
    await user().click(within(dialog).getByRole("button", { name: "Coba lagi" }));
    await waitFor(() => expect(simpan(dialog)).toBeEnabled());
  });

  it("saves no draft for the preselected plan, and preselects again on reopening", async () => {
    const view = renderShop(<PlatformShopsPage />);
    await user().click(await screen.findByRole("button", { name: "Toko baru" }));
    const combo = () => screen.getByRole("combobox", { name: "Paket" });
    await waitFor(() => expect(combo()).toHaveTextContent("Omza Mulai"));
    await user().click(screen.getByRole("button", { name: "Batal" }));
    await waitForModalClosed();
    await user().click(screen.getByRole("button", { name: "Toko baru", hidden: true }));
    await waitFor(() => expect(combo()).toHaveTextContent("Omza Mulai"));
    // Past the draft's debounce; unmounting flushes what is queued.
    await new Promise((resolve) => setTimeout(resolve, 400));
    view.unmount();
    expect(JSON.stringify(sessionStorage)).not.toContain("plan_code");
  });

  it("shows that a plan stopped being sold, and offers what is sold now", async () => {
    actions.createPlatformShopAction.mockResolvedValue(fail("Paket ini sudah tidak dijual"));
    const dialog = await openFilled();
    actions.listPlansAction.mockResolvedValue([TUMBUH]);
    await user().click(simpan(dialog));
    expect(await screen.findByText("Paket ini sudah tidak dijual")).toBeInTheDocument();
    await waitFor(() =>
      expect(within(dialog).getByRole("combobox", { name: "Paket" })).toHaveTextContent(
        "Omza Tumbuh"
      )
    );
  });

  it("says when the org list fails, and refetches on Coba lagi", async () => {
    orgActions.listPlatformOrgsAction.mockRejectedValueOnce(new Error("down"));
    renderShop(<PlatformShopsPage />);
    await user().click(await screen.findByRole("button", { name: "Toko baru" }));
    const dialog = await screen.findByRole("dialog");
    expect(
      await within(dialog).findByText("Daftar organisasi tidak bisa dimuat")
    ).toBeInTheDocument();
    await user().click(within(dialog).getByRole("button", { name: "Coba lagi" }));
    await waitFor(() =>
      expect(
        within(dialog).queryByText("Daftar organisasi tidak bisa dimuat")
      ).not.toBeInTheDocument()
    );
    expect(orgActions.listPlatformOrgsAction).toHaveBeenCalledTimes(2);
    await pick(dialog, "Organisasi", ORG_OPTION);
  });

  it("asks for the org list only once the modal is open", async () => {
    renderShop(<PlatformShopsPage />);
    await screen.findByText("Toko Contoh");
    expect(orgActions.listPlatformOrgsAction).not.toHaveBeenCalled();
  });

  it("filters by org id once it is a whole uuid", async () => {
    renderShop(<PlatformShopsPage />);
    await screen.findByText("Toko Contoh");
    const box = screen.getByRole("searchbox");
    await user().type(box, "abc");
    expect(await screen.findByText("ID organisasi harus UUID")).toBeInTheDocument();
    expect(actions.listPlatformShopsAction).toHaveBeenCalledTimes(1);
    await user().clear(box);
    await user().type(box, ORG);
    await waitFor(() =>
      expect(actions.listPlatformShopsAction).toHaveBeenLastCalledWith({
        page: 1,
        page_size: 20,
        org_id: ORG,
      })
    );
  });

  it("shows the empty state", async () => {
    actions.listPlatformShopsAction.mockResolvedValue({ items: [], total: 0 });
    renderShop(<PlatformShopsPage />);
    expect(await screen.findByText("Belum ada toko")).toBeInTheDocument();
  });

  it("shows an error with a retry", async () => {
    actions.listPlatformShopsAction.mockRejectedValueOnce(new Error("down"));
    renderShop(<PlatformShopsPage />);
    await user().click(await screen.findByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByText("Toko Contoh")).toBeInTheDocument();
  });

  it("uses cards on mobile", async () => {
    mobile = true;
    renderShop(<PlatformShopsPage />);
    expect(await screen.findByText("Toko Contoh")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Lihat detail Toko Contoh" })).toHaveAttribute(
      "href",
      "/platform/toko/s1"
    );
  });
});

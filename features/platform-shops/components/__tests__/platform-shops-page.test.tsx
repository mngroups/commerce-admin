import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SETTINGS } from "@/test-utils/fixtures/shop";
import { waitForModalClosed } from "@/test-utils/modal";
import { ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

const actions = { listPlatformShopsAction: vi.fn(), createPlatformShopAction: vi.fn() };
vi.mock("../../actions/platform-shops.actions", () => actions);
let mobile = false;
vi.mock("@mono/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mono/hooks")>()),
  useIsMobile: () => mobile,
}));

const { PlatformShopsPage } = await import("../platform-shops-page");

const ORG = "3f1c2a4e-8b7d-4c6a-9e5f-1a2b3c4d5e6f";
const user = () => userEvent.setup({ pointerEventsCheck: 0 });

describe("PlatformShopsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mobile = false;
    sessionStorage.clear();
    window.history.replaceState(null, "", "/platform/toko");
    actions.listPlatformShopsAction.mockResolvedValue({ items: [SETTINGS], total: 1 });
  });

  it("lists shops with a detail button", async () => {
    renderShop(<PlatformShopsPage />);
    const row = (await screen.findByText("Toko Contoh")).closest("tr") as HTMLElement;
    expect(within(row).getByText("toko-contoh")).toBeInTheDocument();
    expect(within(row).getByText("toko.contoh.id")).toBeInTheDocument();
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

  it("creates a shop after validating the org id and slug", async () => {
    actions.createPlatformShopAction.mockResolvedValue(ok(SETTINGS));
    renderShop(<PlatformShopsPage />);
    await user().click(await screen.findByRole("button", { name: "Toko baru" }));
    const dialog = await screen.findByRole("dialog");
    const id = within(dialog).getByRole("textbox", { name: "ID organisasi" });
    await user().type(id, "abc");
    expect(await within(dialog).findByText("ID organisasi harus UUID")).toBeInTheDocument();
    await user().clear(id);
    await user().type(id, ORG);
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
        id: ORG,
        slug: "toko-baru",
        name: "Toko Baru",
      })
    );
    expect(await screen.findByText("Toko dibuat")).toBeInTheDocument();
    await waitForModalClosed();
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

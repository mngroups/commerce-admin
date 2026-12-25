import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { THEME_DETAIL, THEME_SHOPS } from "@/test-utils/fixtures/platform-themes";
import { waitForModalClosed } from "@/test-utils/modal";
import { fail, ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

const actions = {
  getPlatformThemeAction: vi.fn(),
  grantThemeAction: vi.fn(),
  revokeThemeAction: vi.fn(),
  listThemeShopsAction: vi.fn(),
  themePreviewTokenAction: vi.fn(),
};
vi.mock("../../actions/platform-themes.actions", () => actions);

const { ThemeDetailPage } = await import("../theme-detail-page");

const user = () => userEvent.setup({ pointerEventsCheck: 0 });
const [SHOP] = THEME_DETAIL.shops;
const show = () => renderShop(<ThemeDetailPage id="toko-ani" />);

describe("ThemeDetailPage", () => {
  beforeEach(() => {
    // The preview checks that the shop's address opens.
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response())
    );
    vi.clearAllMocks();
    actions.getPlatformThemeAction.mockResolvedValue(THEME_DETAIL);
    actions.listThemeShopsAction.mockResolvedValue(THEME_SHOPS);
    actions.themePreviewTokenAction.mockResolvedValue(
      ok({ token: "tk", expires_at: new Date(Date.now() + 600_000).toISOString() })
    );
  });

  it("shows access, versions and the theme on a shop that has it", async () => {
    show();
    expect(await screen.findByRole("heading", { name: "Toko Ani" })).toBeInTheDocument();
    expect(screen.getByText("Dipakai")).toBeInTheDocument();
    expect(screen.getByText("Versi 2 (terbaru)")).toBeInTheDocument();
    expect(screen.getByText(/oleh theme:import/)).toBeInTheDocument();
    expect(await screen.findByTitle("Pratinjau toko")).toBeInTheDocument();
    expect(actions.themePreviewTokenAction).toHaveBeenCalledWith("s1", { theme_id: "toko-ani" });
  });

  it("gives access to a shop that has none", async () => {
    const added = { ...SHOP, id: "s2", name: "Toko Budi", live: false, in_draft: false };
    actions.grantThemeAction.mockResolvedValue(
      ok({ ...THEME_DETAIL, shops: [...THEME_DETAIL.shops, added] })
    );
    show();
    expect(await screen.findByRole("button", { name: "Beri akses" })).toBeDisabled();
    await user().click(await screen.findByRole("combobox", { name: "Beri akses ke" }));
    expect(screen.queryByRole("option", { name: /Toko Contoh/ })).not.toBeInTheDocument();
    await user().click(await screen.findByRole("option", { name: /Toko Budi/ }));
    await user().click(screen.getByRole("button", { name: "Beri akses" }));
    expect(
      await screen.findByRole("button", { name: "Cabut akses Toko Budi" })
    ).toBeInTheDocument();
    expect(actions.grantThemeAction).toHaveBeenCalledWith("toko-ani", "s2");
    expect(await screen.findByText("Akses tema diberikan")).toBeInTheDocument();
  });

  it("explains what revoking a live theme means, then keeps listing the shop", async () => {
    actions.revokeThemeAction.mockResolvedValue(
      ok({ ...THEME_DETAIL, shops: [{ ...SHOP, granted_by: null, granted_at: null }] })
    );
    show();
    await user().click(await screen.findByRole("button", { name: "Cabut akses Toko Contoh" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Tampilannya tidak berubah");
    expect(actions.revokeThemeAction).not.toHaveBeenCalled();
    await user().click(within(dialog).getByRole("button", { name: "Cabut akses" }));
    await waitForModalClosed();
    expect(actions.revokeThemeAction).toHaveBeenCalledWith("toko-ani", "s1");
    expect(screen.getByText("Akses dicabut")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Cabut akses Toko Contoh", hidden: true })
    ).not.toBeInTheDocument();
  });

  it.each([
    [{ live: true, in_draft: false }, "drafnya, yang sudah memakai tema lain"],
    [{ live: false, in_draft: true }, "Draf toko ini memakai tema ini"],
    [{ live: false, in_draft: false }, "hilang dari pilihan tema"],
  ])("words the confirmation for %o", async (use, text) => {
    actions.getPlatformThemeAction.mockResolvedValue({
      ...THEME_DETAIL,
      shops: [{ ...SHOP, ...use }],
    });
    show();
    await user().click(await screen.findByRole("button", { name: "Cabut akses Toko Contoh" }));
    expect(await screen.findByRole("dialog")).toHaveTextContent(text);
  });

  it("shows why access could not be changed", async () => {
    actions.revokeThemeAction.mockResolvedValue(fail("Sedang sibuk, coba lagi sebentar", 503));
    show();
    await user().click(await screen.findByRole("button", { name: "Cabut akses Toko Contoh" }));
    await user().click(
      within(await screen.findByRole("dialog")).getByRole("button", { name: "Cabut akses" })
    );
    expect(await screen.findByText("Sedang sibuk, coba lagi sebentar")).toBeInTheDocument();
    await waitForModalClosed();
  });

  it("says so when no shop has access yet", async () => {
    actions.getPlatformThemeAction.mockResolvedValue({ ...THEME_DETAIL, shops: [] });
    show();
    expect(await screen.findByText("Belum ada toko yang punya akses.")).toBeInTheDocument();
    expect(screen.queryByTitle("Pratinjau toko")).not.toBeInTheDocument();
  });

  it("keeps the preview on its shop when another one gets access", async () => {
    const first = { ...SHOP, id: "s0", name: "Aaa", live: false, in_draft: false };
    actions.listThemeShopsAction.mockResolvedValue([
      ...THEME_SHOPS,
      { ...THEME_SHOPS[0], id: "s0", name: "Aaa", preview_origin: "https://aaa.omza.test" },
    ]);
    actions.grantThemeAction.mockResolvedValue(
      ok({ ...THEME_DETAIL, shops: [first, ...THEME_DETAIL.shops] })
    );
    show();
    const before = await screen.findByTitle("Pratinjau toko");
    await user().click(await screen.findByRole("combobox", { name: "Beri akses ke" }));
    await user().click(await screen.findByRole("option", { name: /Aaa/ }));
    await user().click(screen.getByRole("button", { name: "Beri akses" }));
    await screen.findByRole("button", { name: "Cabut akses Aaa" });
    expect(screen.getByTitle("Pratinjau toko")).toBe(before);
  });

  it("offers a retry when the shops to give access to did not load", async () => {
    actions.getPlatformThemeAction.mockResolvedValue({ ...THEME_DETAIL, look: null });
    actions.listThemeShopsAction.mockRejectedValueOnce(new Error("down"));
    show();
    await user().click(await screen.findByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByRole("combobox", { name: "Beri akses ke" })).toBeInTheDocument();
  });

  it("opens a theme whose format is too old, without a preview", async () => {
    actions.getPlatformThemeAction.mockResolvedValue({ ...THEME_DETAIL, look: null });
    show();
    expect(await screen.findByText("Tema ini tidak bisa ditampilkan")).toBeInTheDocument();
    expect(actions.themePreviewTokenAction).not.toHaveBeenCalled();
  });

  it("says when a theme does not exist, and retries after an error", async () => {
    actions.getPlatformThemeAction
      .mockRejectedValueOnce(new Error("down"))
      .mockResolvedValueOnce(null);
    show();
    await user().click(await screen.findByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByText("Tema tidak ditemukan")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("link", { name: "Kembali ke daftar tema" })).toHaveAttribute(
        "href",
        "/platform/tema"
      )
    );
  });
});

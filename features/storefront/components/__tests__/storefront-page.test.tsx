import { defaultStorefrontConfig } from "@mono/commerce";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { VIEW } from "@/test-utils/fixtures/storefront";
import { fail, ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

import type { StorefrontPageData } from "../../schema";

const actions = {
  getStorefrontAction: vi.fn(),
  saveDraftAction: vi.fn(),
  publishAction: vi.fn(),
  previewTokenAction: vi.fn(),
};
vi.mock("../../actions/storefront.actions", () => actions);
// The tabs have their own tests; here one button stands in for any edit.
vi.mock("../theme-tab", async () => {
  const { PlainButton } = await import("@mono/ui");
  return {
    ThemeTab: ({
      editor,
    }: {
      editor: {
        config: { theme: { preset: string } };
        setTheme: (p: object) => void;
        setBrand: (p: object) => void;
      };
    }) => (
      <>
        <p>Tema kini: {editor.config.theme.preset}</p>
        <PlainButton type="button" onClick={() => editor.setTheme({ preset: "elegan" })}>
          Ubah tema
        </PlainButton>
        <PlainButton type="button" onClick={() => editor.setTheme({ preset: "minimal" })}>
          Ubah lagi
        </PlainButton>
        <PlainButton type="button" onClick={() => editor.setBrand({ announcement: { text: "" } })}>
          Kosongkan pengumuman
        </PlainButton>
      </>
    ),
  };
});

const { StorefrontPage } = await import("../storefront-page");

const DATA: StorefrontPageData = {
  view: VIEW,
  media: {},
  store: {
    preview_origin: "https://toko-1.omza.mngroup.id",
    public_url: "https://toko-1.omza.mngroup.id",
  },
  custom_domain: null,
};

/** Makes the draft dirty through the (mocked) Tema tab. */
async function editPreset() {
  await userEvent.click(await screen.findByRole("tab", { name: "Tema" }));
  await userEvent.click(screen.getByRole("button", { name: "Ubah tema" }));
}

describe("StorefrontPage", () => {
  beforeEach(() => {
    // The preview checks that the shop's address opens.
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response())
    );
    vi.clearAllMocks();
    actions.getStorefrontAction.mockResolvedValue(DATA);
    actions.saveDraftAction.mockImplementation(async (config) => ok({ ...VIEW, draft: config }));
    actions.publishAction.mockResolvedValue(ok({ ...VIEW, published_at: "2026-12-14T03:00:00Z" }));
    actions.previewTokenAction.mockResolvedValue(
      ok({ token: "t1", expires_at: new Date(Date.now() + 900_000).toISOString() })
    );
  });

  it("shows a skeleton, then the tabs and the store link", async () => {
    let resolve: (d: StorefrontPageData) => void = () => {};
    actions.getStorefrontAction.mockReturnValue(new Promise((r) => (resolve = r)));
    renderShop(<StorefrontPage />);
    expect(screen.getByTestId("storefront-skeleton")).toBeInTheDocument();
    resolve(DATA);
    for (const name of ["Tema", "Beranda", "Footer", "Domain"])
      expect(await screen.findByRole("tab", { name })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Lihat toko/ })).toHaveAttribute(
      "href",
      "https://toko-1.omza.mngroup.id"
    );
    expect(screen.getByText("Belum pernah diterbitkan")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Draf tersimpan otomatis");
    expect(screen.queryByRole("button", { name: "Simpan draf" })).not.toBeInTheDocument();
  });

  it("explains a missing store address", async () => {
    actions.getStorefrontAction.mockResolvedValue({ ...DATA, store: null });
    renderShop(<StorefrontPage />);
    expect(await screen.findByText("Alamat toko belum dikonfigurasi")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Lihat toko/ })).not.toBeInTheDocument();
  });

  it("saves the draft, then publishes after the confirm", async () => {
    renderShop(<StorefrontPage />);
    await editPreset();
    await userEvent.click(screen.getByRole("button", { name: "Terbitkan" }));
    expect(screen.getByText("Pengunjung toko akan langsung melihat perubahan ini.")).toBeVisible();
    const dialogs = screen.getAllByRole("button", { name: "Terbitkan" });
    await userEvent.click(dialogs[dialogs.length - 1]);
    await waitFor(() => expect(actions.publishAction).toHaveBeenCalled());
    expect(actions.saveDraftAction).toHaveBeenCalledTimes(1);
    expect(actions.saveDraftAction.mock.invocationCallOrder[0]).toBeLessThan(
      actions.publishAction.mock.invocationCallOrder[0]
    );
  });

  it("saves an edit by itself and then renews the preview", async () => {
    renderShop(<StorefrontPage />);
    const before = await screen.findByTitle("Pratinjau toko");
    expect(before).toHaveAttribute("src", "https://toko-1.omza.mngroup.id/api/preview?token=t1");
    await editPreset();
    await userEvent.click(screen.getByRole("button", { name: "Ubah lagi" }));
    await waitFor(() => expect(screen.getByTitle("Pratinjau toko")).not.toBe(before));
    // Quick edits travel together.
    expect(actions.saveDraftAction).toHaveBeenCalledTimes(1);
    expect(actions.saveDraftAction.mock.calls[0][0].theme.preset).toBe("minimal");
    expect(screen.getByRole("status")).toHaveTextContent("Draf tersimpan otomatis");
    expect(actions.publishAction).not.toHaveBeenCalled();
  });

  it("saves one at a time, and sends what changed meanwhile", async () => {
    const finish: (() => void)[] = [];
    actions.saveDraftAction.mockImplementation(
      (config) => new Promise((r) => finish.push(() => r(ok({ ...VIEW, draft: config }))))
    );
    renderShop(<StorefrontPage />);
    await editPreset();
    await waitFor(() => expect(finish).toHaveLength(1));
    await userEvent.click(screen.getByRole("button", { name: "Ubah lagi" }));
    await new Promise((r) => setTimeout(r, 900));
    expect(finish).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent("Menyimpan draf…");
    finish[0]();
    await waitFor(() => expect(finish).toHaveLength(2));
    expect(actions.saveDraftAction.mock.calls[1][0].theme.preset).toBe("minimal");
    finish[1]();
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Draf tersimpan otomatis")
    );
  });

  it("says what keeps the draft from being saved, and does not publish it", async () => {
    renderShop(<StorefrontPage />);
    await userEvent.click(await screen.findByRole("tab", { name: "Tema" }));
    await userEvent.click(screen.getByRole("button", { name: "Kosongkan pengumuman" }));
    expect(screen.getByRole("status")).toHaveTextContent(
      "Perubahan belum tersimpan: Teks pengumuman wajib diisi"
    );
    await userEvent.click(screen.getByRole("button", { name: "Terbitkan" }));
    const buttons = screen.getAllByRole("button", { name: "Terbitkan" });
    await userEvent.click(buttons[buttons.length - 1]);
    expect(
      await screen.findByText("Periksa isian: Teks pengumuman wajib diisi")
    ).toBeInTheDocument();
    expect(actions.saveDraftAction).not.toHaveBeenCalled();
    expect(actions.publishAction).not.toHaveBeenCalled();
  });

  it("names the sections buyers will not see before publishing", async () => {
    actions.getStorefrontAction.mockResolvedValue({
      ...DATA,
      view: { ...VIEW, draft: defaultStorefrontConfig("Toko 1") },
    });
    renderShop(<StorefrontPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Terbitkan" }));
    expect(await screen.findByRole("dialog")).toHaveTextContent(
      /Belum diisi, jadi tidak tampil ke pembeli: Keunggulan, Kategori, Produk pilihan, Banner promo, Testimoni, Tentang, Kontak/
    );
  });

  it("says when a save failed, and tries again on request", async () => {
    actions.saveDraftAction.mockResolvedValueOnce(fail("Server sibuk"));
    renderShop(<StorefrontPage />);
    await editPreset();
    expect(await screen.findByText(/Draf gagal disimpan/)).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 900));
    expect(actions.saveDraftAction).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Draf tersimpan otomatis")
    );
    expect(actions.saveDraftAction).toHaveBeenCalledTimes(2);
  });

  it("goes back to the published look after the confirm", async () => {
    actions.getStorefrontAction.mockResolvedValue({
      ...DATA,
      view: {
        ...VIEW,
        published_at: "2026-12-14T03:00:00Z",
        published: { ...VIEW.draft, theme: { ...VIEW.draft.theme, preset: "hangat" } },
      },
    });
    renderShop(<StorefrontPage />);
    expect(await screen.findByText("Tema kini: segar")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Kembalikan ke versi terbit" }));
    expect(actions.saveDraftAction).not.toHaveBeenCalled();
    await userEvent.click(await screen.findByRole("button", { name: "Kembalikan" }));
    expect(screen.getByText("Tema kini: hangat")).toBeInTheDocument();
    await waitFor(() => expect(actions.saveDraftAction).toHaveBeenCalledTimes(1));
    expect(actions.saveDraftAction.mock.calls[0][0].theme.preset).toBe("hangat");
  });

  it("saves the last edit when the page is left right away", async () => {
    const { unmount } = renderShop(<StorefrontPage />);
    await editPreset();
    unmount();
    await waitFor(() => expect(actions.saveDraftAction).toHaveBeenCalledTimes(1));
  });

  it("asks before leaving only when something cannot be saved", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const link = document.createElement("a");
    link.href = "/pesanan";
    document.body.append(link);
    const click = () =>
      link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    renderShop(<StorefrontPage />);
    await editPreset();
    expect(click()).toBe(true);
    expect(confirm).not.toHaveBeenCalled();
    // Closing the tab would cut the save off: that still asks.
    const unload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: "Kosongkan pengumuman" }));
    expect(click()).toBe(false);
    expect(confirm).toHaveBeenCalledWith(
      "Ada perubahan yang belum tersimpan. Tinggalkan halaman ini?"
    );
    confirm.mockReturnValue(true);
    expect(click()).toBe(true);
    link.remove();
    confirm.mockRestore();
  });
});

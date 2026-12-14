import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { VIEW } from "@/test-utils/fixtures/storefront";
import { ok } from "@/test-utils/query";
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
    ThemeTab: ({ editor }: { editor: { setTheme: (p: object) => void } }) => (
      <PlainButton type="button" onClick={() => editor.setTheme({ preset: "elegan" })}>
        Ubah tema
      </PlainButton>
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
    expect(screen.getByRole("button", { name: "Simpan draf" })).toBeDisabled();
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

  it("reloads the preview after a save", async () => {
    renderShop(<StorefrontPage />);
    const before = await screen.findByTitle("Pratinjau toko");
    expect(before).toHaveAttribute("src", "https://toko-1.omza.mngroup.id/api/preview?token=t1");
    await editPreset();
    await userEvent.click(screen.getByRole("button", { name: "Simpan draf" }));
    await waitFor(() => expect(screen.getByTitle("Pratinjau toko")).not.toBe(before));
  });

  it("blocks an invalid draft before calling the API", async () => {
    actions.getStorefrontAction.mockResolvedValue({
      ...DATA,
      view: {
        ...VIEW,
        draft: {
          ...VIEW.draft,
          home: {
            sections: [
              {
                id: "hero",
                type: "hero",
                model: "split",
                visible: true,
                content: { title: "Halo" },
              },
            ],
          },
        },
      },
    });
    renderShop(<StorefrontPage />);
    await editPreset();
    await userEvent.click(screen.getByRole("button", { name: "Simpan draf" }));
    expect(
      await screen.findByText("Periksa isian: Model hero ini membutuhkan gambar")
    ).toBeInTheDocument();
    expect(actions.saveDraftAction).not.toHaveBeenCalled();
    expect(screen.getByRole("tab", { name: "Beranda" })).toHaveAttribute("aria-selected", "true");
  });

  it("guards unsaved edits on leave", async () => {
    const add = vi.spyOn(window, "addEventListener");
    renderShop(<StorefrontPage />);
    await screen.findByRole("tab", { name: "Tema" });
    expect(add.mock.calls.some(([type]) => type === "beforeunload")).toBe(false);
    await editPreset();
    expect(add.mock.calls.some(([type]) => type === "beforeunload")).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: "Simpan draf" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Simpan draf" })).toBeDisabled());
  });

  it("asks before leaving through an in-app link with unsaved edits", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const link = document.createElement("a");
    link.href = "/pesanan";
    link.textContent = "Pesanan";
    document.body.append(link);
    renderShop(<StorefrontPage />);
    await screen.findByRole("tab", { name: "Tema" });
    expect(link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }))).toBe(
      true
    );
    expect(confirm).not.toHaveBeenCalled();
    await editPreset();
    const unload = new Event("beforeunload", { cancelable: true }) as BeforeUnloadEvent;
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(true);
    expect(link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }))).toBe(
      false
    );
    expect(confirm).toHaveBeenCalledWith("Perubahan belum disimpan. Tinggalkan halaman ini?");
    confirm.mockReturnValue(true);
    const leave = new MouseEvent("click", { bubbles: true, cancelable: true });
    link.addEventListener("click", (e) => e.preventDefault(), { once: true });
    link.dispatchEvent(leave);
    expect(confirm).toHaveBeenCalledTimes(2);
    link.remove();
    confirm.mockRestore();
  });
});

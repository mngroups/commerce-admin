import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRouter } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CHECK, MANIFEST, THEME_SHOPS } from "@/test-utils/fixtures/platform-themes";
import { fail, ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

const actions = {
  checkThemeAction: vi.fn(),
  saveThemeAction: vi.fn(),
  listThemeShopsAction: vi.fn(),
  themePreviewTokenAction: vi.fn(),
};
vi.mock("../../actions/platform-themes.actions", () => actions);

const { ImportThemePage } = await import("../import-theme-page");

const user = () => userEvent.setup({ pointerEventsCheck: 0 });
const json = (body: unknown, name = "tema.json") =>
  new File([typeof body === "string" ? body : JSON.stringify(body)], name, {
    type: "application/json",
  });
const pick = (file: File) => user().upload(screen.getByTestId("theme-file-input"), file);
const saveButton = () => screen.findByRole("button", { name: "Simpan tema" });
const push = () => useRouter().push;

describe("ImportThemePage", () => {
  beforeEach(() => {
    // The preview checks that the shop's address opens.
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response())
    );
    vi.clearAllMocks();
    actions.checkThemeAction.mockResolvedValue(ok(CHECK));
    actions.listThemeShopsAction.mockResolvedValue(THEME_SHOPS);
    actions.themePreviewTokenAction.mockResolvedValue(
      ok({ token: "tk", expires_at: new Date(Date.now() + 600_000).toISOString() })
    );
  });

  it("checks a file, previews it unsaved on a picked shop, then saves and opens it", async () => {
    actions.saveThemeAction.mockResolvedValue(ok({ id: "toko-ani", version: 1, refreshed: 0 }));
    renderShop(<ImportThemePage />);
    await pick(json(MANIFEST));
    expect(await screen.findByText("Tema baru, akan menjadi versi 1")).toBeInTheDocument();
    expect(screen.queryByText(/Langsung tampil/)).not.toBeInTheDocument();
    expect(screen.queryByTitle("Pratinjau toko")).not.toBeInTheDocument();

    await user().click(await screen.findByRole("combobox", { name: "Lihat di toko" }));
    expect(screen.queryByRole("option", { name: /Toko Budi/ })).not.toBeInTheDocument(); // suspended
    await user().click(await screen.findByRole("option", { name: /Toko Contoh/ }));
    expect(await screen.findByTitle("Pratinjau toko")).toHaveAttribute(
      "src",
      "https://toko-contoh.omza.test/api/preview?token=tk"
    );
    expect(actions.themePreviewTokenAction).toHaveBeenCalledWith("s1", { manifest: MANIFEST });
    expect(actions.saveThemeAction).not.toHaveBeenCalled();

    await user().click(await saveButton());
    await waitFor(() => expect(push()).toHaveBeenCalledWith("/platform/tema/toko-ani"));
    expect(actions.saveThemeAction).toHaveBeenCalledWith({ manifest: MANIFEST, base_version: 0 });
    expect(await screen.findByText("Tema tersimpan sebagai versi 1")).toBeInTheDocument();
  });

  it("warns about the live stores a new version changes, and previews on the first", async () => {
    actions.checkThemeAction.mockResolvedValue(
      ok({
        ...CHECK,
        base_version: 2,
        live_shops: [{ id: "s1", name: "Toko Contoh", slug: "toko-contoh" }],
      })
    );
    renderShop(<ImportThemePage />);
    await pick(json(MANIFEST));
    expect(await screen.findByText("Tema ini sudah ada, akan menjadi versi 3")).toBeInTheDocument();
    expect(screen.getByText("Langsung tampil di 1 toko")).toBeInTheDocument();
    expect(await screen.findByTitle("Pratinjau toko")).toHaveAttribute(
      "src",
      expect.stringContaining("toko-contoh.omza.test")
    );
  });

  it("puts the preview before the save button, for phones and screen readers", async () => {
    renderShop(<ImportThemePage />);
    await pick(json(MANIFEST));
    const save = await saveButton();
    const preview = await screen.findByRole("heading", { name: "Pratinjau" });
    expect(preview.compareDocumentPosition(save)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("lists what is wrong by field and offers no save", async () => {
    actions.checkThemeAction.mockResolvedValue(
      ok({
        ...CHECK,
        theme: null,
        issues: [
          { path: "tokens.light.text", message: "Kontras dengan card kurang dari 4,5:1" },
          { path: "", message: "Kolom tidak dikenal: css" },
        ],
      })
    );
    renderShop(<ImportThemePage />);
    await pick(json({ css: "x" }));
    expect(await screen.findByText("tokens.light.text")).toBeInTheDocument();
    expect(screen.getByText("seluruh file")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Perbaiki 2 hal ini");
    expect(screen.queryByRole("button", { name: "Simpan tema" })).not.toBeInTheDocument();
  });

  it("refuses a file that is not JSON without asking the API", async () => {
    renderShop(<ImportThemePage />);
    await pick(json("{ rusak"));
    expect(await screen.findByText("File ini bukan JSON yang valid.")).toBeInTheDocument();
    expect(actions.checkThemeAction).not.toHaveBeenCalled();
  });

  it("can check again after the API was unreachable", async () => {
    actions.checkThemeAction.mockResolvedValueOnce(fail("Server tidak merespons", 503));
    renderShop(<ImportThemePage />);
    await pick(json(MANIFEST));
    expect(await screen.findByText("Server tidak merespons")).toBeInTheDocument();
    await user().click(screen.getByRole("button", { name: "Periksa lagi" }));
    expect(await saveButton()).toBeEnabled();
  });

  it("locks the file while it is being saved", async () => {
    actions.saveThemeAction.mockReturnValue(new Promise(() => {}));
    renderShop(<ImportThemePage />);
    await pick(json(MANIFEST));
    expect(screen.getByText("Ganti file")).toBeInTheDocument();
    await user().click(await saveButton());
    await waitFor(() => expect(screen.queryByText("Ganti file")).not.toBeInTheDocument());
  });

  it("checks again when someone else imported the theme meanwhile", async () => {
    actions.saveThemeAction.mockResolvedValue(fail("Tema ini baru saja diimpor orang lain", 409));
    renderShop(<ImportThemePage />);
    await pick(json(MANIFEST));
    const button = await saveButton();
    actions.checkThemeAction.mockResolvedValue(ok({ ...CHECK, base_version: 1 }));
    await user().click(button);
    expect(await screen.findByText("Tema ini sudah ada, akan menjadi versi 2")).toBeInTheDocument();
    expect(await screen.findByText("Tema ini baru saja diimpor orang lain")).toBeInTheDocument();
    expect(push()).not.toHaveBeenCalled();
  });

  it("keeps the newest file's answer when an older check finishes later", async () => {
    let slow: (v: unknown) => void = () => {};
    actions.checkThemeAction
      .mockReturnValueOnce(new Promise((r) => (slow = r)))
      .mockResolvedValueOnce(ok({ ...CHECK, base_version: 4 }));
    renderShop(<ImportThemePage />);
    const input = screen.getByTestId("theme-file-input");
    await user().upload(input, json(MANIFEST, "lama.json"));
    await waitFor(() => expect(actions.checkThemeAction).toHaveBeenCalledTimes(1));
    await user().upload(screen.getByTestId("theme-file-input"), json(MANIFEST, "baru.json"));
    expect(await screen.findByText(/akan menjadi versi 5/)).toBeInTheDocument();
    slow(ok(CHECK));
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.getByText(/akan menjadi versi 5/)).toBeInTheDocument();
  });

  it("retries the shop list", async () => {
    actions.listThemeShopsAction.mockRejectedValueOnce(new Error("down"));
    renderShop(<ImportThemePage />);
    await pick(json(MANIFEST));
    await user().click(await screen.findByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByRole("combobox", { name: "Lihat di toko" })).toBeInTheDocument();
  });
});

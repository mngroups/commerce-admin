import { defaultStorefrontConfig } from "@mono/commerce";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { fakeEditor } from "@/test-utils/fixtures/editor";
import { DRAFT } from "@/test-utils/fixtures/storefront";

vi.mock("../section-sheet", () => ({
  SectionSheet: ({
    section,
    onSave,
    onPreview,
    onOpenChange,
  }: {
    section: { id: string };
    onSave: (s: object) => void;
    onPreview: (s: object) => void;
    onOpenChange: (open: boolean) => void;
  }) => (
    <div role="dialog" aria-label="sheet">
      <p>Mengubah {section.id}</p>
      <button type="button" onClick={() => onSave({ ...section, visible: false })}>
        Simpan section
      </button>
      <button type="button" onClick={() => onPreview({ ...section, model: "theme" })}>
        Coba section
      </button>
      <button type="button" onClick={() => onOpenChange(false)}>
        Batal section
      </button>
    </div>
  ),
}));

const { HomeTab } = await import("../home-tab");

const user = userEvent.setup();
const rows = () =>
  within(screen.getByRole("list", { name: "Section beranda" })).getAllByRole("listitem");

describe("HomeTab", () => {
  it("lists the sections with their model and hidden state", () => {
    const editor = fakeEditor();
    editor.config.home.sections[1].visible = false;
    render(
      <HomeTab editor={editor} errors={{ hero: "Model hero ini membutuhkan gambar" }} media={{}} />
    );
    expect(rows()).toHaveLength(2);
    expect(rows()[0]).toHaveTextContent("Banner utama");
    expect(rows()[0]).toHaveTextContent("Gambar samping");
    expect(rows()[0]).toHaveTextContent("Model hero ini membutuhkan gambar");
    expect(rows()[1]).toHaveTextContent("Tersembunyi");
  });

  it("moves, hides and edits a section", async () => {
    const editor = fakeEditor();
    render(<HomeTab editor={editor} errors={{}} media={{}} />);
    const first = within(rows()[0]);
    expect(first.getByRole("button", { name: "Naikkan Banner utama" })).toBeDisabled();
    await user.click(first.getByRole("button", { name: "Turunkan Banner utama" }));
    expect(editor.moveSection).toHaveBeenCalledWith("hero", 1);
    await user.click(first.getByRole("switch", { name: "Tampilkan Banner utama" }));
    expect(editor.toggleSection).toHaveBeenCalledWith("hero");
    await user.click(first.getByRole("button", { name: "Ubah Banner utama" }));
    expect(screen.getByText("Mengubah hero")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Simpan section" }));
    expect(editor.updateSection).toHaveBeenCalledWith(
      "hero",
      expect.objectContaining({ visible: false })
    );
  });

  it("previews while the sheet is open and puts the section back on cancel", async () => {
    const editor = fakeEditor();
    const original = editor.config.home.sections[0];
    render(<HomeTab editor={editor} errors={{}} media={{}} />);
    await user.click(screen.getByRole("button", { name: "Ubah Banner utama" }));
    await user.click(screen.getByRole("button", { name: "Coba section" }));
    expect(editor.updateSection).toHaveBeenLastCalledWith(
      "hero",
      expect.objectContaining({ model: "theme" })
    );
    await user.click(screen.getByRole("button", { name: "Batal section" }));
    expect(editor.updateSection).toHaveBeenLastCalledWith("hero", original);
    expect(screen.queryByRole("dialog", { name: "sheet" })).not.toBeInTheDocument();
  });

  it("offers the theme's layouts for all sections, unless all have them", async () => {
    const editor = fakeEditor();
    const { unmount } = render(<HomeTab editor={editor} errors={{}} media={{}} />);
    await user.click(screen.getByRole("button", { name: "Pakai bawaan tema untuk semua" }));
    expect(editor.resetLayouts).toHaveBeenCalled();
    unmount();
    for (const s of editor.config.home.sections) s.model = "theme";
    render(<HomeTab editor={editor} errors={{}} media={{}} />);
    expect(
      screen.queryByRole("button", { name: "Pakai bawaan tema untuk semua" })
    ).not.toBeInTheDocument();
  });

  it("removes a section after the confirm", async () => {
    const editor = fakeEditor();
    render(<HomeTab editor={editor} errors={{}} media={{}} />);
    await user.click(within(rows()[1]).getByRole("button", { name: "Hapus Produk terbaru" }));
    await user.click(await screen.findByRole("button", { name: "Hapus" }));
    expect(editor.removeSection).toHaveBeenCalledWith("new-arrivals");
  });

  it("adds a section from the catalogue", async () => {
    const editor = fakeEditor();
    render(<HomeTab editor={editor} errors={{}} media={{}} />);
    await user.click(screen.getByRole("button", { name: "Tambah section" }));
    await user.click(await screen.findByRole("menuitem", { name: "Keunggulan" }));
    expect(editor.addSection).toHaveBeenCalledWith("usp");
  });

  it("marks unfilled sections, and the contact card until WhatsApp is set", () => {
    const config = defaultStorefrontConfig("Toko 1");
    const { unmount } = render(<HomeTab editor={fakeEditor(config)} errors={{}} media={{}} />);
    const marked = () => rows().filter((r) => r.textContent?.includes("Contoh"));
    expect(marked()).toHaveLength(7);
    expect(rows()[0]).not.toHaveTextContent("Contoh");
    expect(rows().at(-1)).toHaveTextContent("Isi nomor WhatsApp di tab Footer");
    unmount();
    config.footer.socials.whatsapp = "6281234567890";
    render(<HomeTab editor={fakeEditor(config)} errors={{}} media={{}} />);
    expect(marked()).toHaveLength(6);
  });

  it("offers the sections a draft lacks, until it has them all", async () => {
    const editor = fakeEditor();
    const { unmount } = render(<HomeTab editor={editor} errors={{}} media={{}} />);
    await user.click(screen.getByRole("button", { name: "Tampilkan semua section" }));
    expect(editor.addMissingSections).toHaveBeenCalled();
    unmount();
    const full = fakeEditor(defaultStorefrontConfig("Toko 1"));
    render(<HomeTab editor={full} errors={{}} media={{}} />);
    expect(
      screen.queryByRole("button", { name: "Tampilkan semua section" })
    ).not.toBeInTheDocument();
  });

  it("stops adding at 20 sections", () => {
    const full = structuredClone(DRAFT);
    full.home.sections = Array.from({ length: 20 }, (_, i) => ({
      id: `s${i}`,
      type: "contact" as const,
      model: "whatsapp_card" as const,
      visible: true,
      content: { title: "Kontak" },
    }));
    render(<HomeTab editor={fakeEditor(full)} errors={{}} media={{}} />);
    expect(screen.getByRole("button", { name: "Tambah section" })).toBeDisabled();
  });
});

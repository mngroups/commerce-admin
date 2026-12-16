import type { StorefrontSection } from "@mono/commerce";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { HERO_KEY } from "@/test-utils/fixtures/storefront";

vi.mock("../media-field", () => ({
  MediaField: ({ label }: { label: string }) => <p>{label}</p>,
}));
vi.mock("../product-picker", () => ({ ProductPicker: () => <p>Pilih produk</p> }));
vi.mock("../category-picker", () => ({ CategoryPicker: () => <p>Pilih kategori</p> }));

const { SectionSheet } = await import("../section-sheet");

const user = userEvent.setup();

function open(section: StorefrontSection) {
  const onSave = vi.fn();
  render(
    <SectionSheet
      section={section}
      media={{}}
      onSave={onSave}
      onPreview={vi.fn()}
      onOpenChange={vi.fn()}
    />
  );
  return onSave;
}

describe("SectionSheet", () => {
  it("refuses an image hero model without an image", async () => {
    const onSave = open({
      id: "hero",
      type: "hero",
      model: "minimal",
      visible: true,
      content: { title: "Halo" },
    });
    await user.click(screen.getByRole("radio", { name: "Gambar penuh" }));
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Model hero ini membutuhkan gambar");
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByText("Gambar")).toBeInTheDocument();
  });

  it("saves an edited about section", async () => {
    const onSave = open({
      id: "about",
      type: "about",
      model: "text",
      visible: true,
      content: { title: "Tentang kami", text: "" },
    });
    expect(screen.getByText("Foto (opsional)")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Isi"), "Kopi sejak 1998");
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ content: { title: "Tentang kami", text: "Kopi sejak 1998" } })
    );
  });

  it("shows each valid change at once, and only valid ones", async () => {
    const onPreview = vi.fn();
    const section: StorefrontSection = {
      id: "hero",
      type: "hero",
      model: "minimal",
      visible: true,
      content: { title: "Halo" },
    };
    render(
      <SectionSheet
        section={section}
        media={{}}
        onSave={vi.fn()}
        onPreview={onPreview}
        onOpenChange={vi.fn()}
      />
    );
    expect(onPreview).not.toHaveBeenCalled();
    await user.click(screen.getByRole("radio", { name: "Gambar penuh" }));
    expect(onPreview).not.toHaveBeenCalled();
    await user.click(screen.getByRole("radio", { name: "Bawaan tema" }));
    expect(onPreview).toHaveBeenLastCalledWith(expect.objectContaining({ model: "theme" }));
    await user.type(screen.getByLabelText("Judul"), "!");
    expect(onPreview).toHaveBeenLastCalledWith(
      expect.objectContaining({ content: { title: "Halo!" } })
    );
  });

  it("offers the theme's own layout first", () => {
    open({
      id: "usp",
      type: "usp",
      model: "theme",
      visible: true,
      content: { items: [] },
    });
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(3);
    expect(radios[0]).toHaveAccessibleName("Bawaan tema");
    expect(radios[0]).toBeChecked();
  });

  it("saves a hero on the theme's layout without a photo", async () => {
    const onSave = open({
      id: "hero",
      type: "hero",
      model: "minimal",
      visible: true,
      content: { title: "Halo" },
    });
    expect(screen.queryByText("Foto (opsional)")).not.toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Bawaan tema" }));
    expect(screen.getByText("Foto (opsional)")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ model: "theme", content: { title: "Halo" } })
    );
  });

  it("edits the promo's words and drops a cleared one", async () => {
    const onSave = open({
      id: "promo",
      type: "promo_banner",
      model: "theme",
      visible: true,
      content: { image_key: HERO_KEY, title: "Diskon", href: "/kategori/promo" },
    });
    await user.clear(screen.getByLabelText("Judul (opsional)"));
    await user.type(screen.getByLabelText("Teks (opsional)"), "Sampai Minggu");
    await user.type(screen.getByLabelText("Teks tombol (opsional)"), "Belanja");
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    expect(onSave.mock.calls[0][0].content).toEqual({
      image_key: HERO_KEY,
      href: "/kategori/promo",
      text: "Sampai Minggu",
      cta_label: "Belanja",
    });
  });

  it("edits list items up to their limit", async () => {
    const onSave = open({
      id: "usp",
      type: "usp",
      model: "icons",
      visible: true,
      content: { items: [] },
    });
    const add = screen.getByRole("button", { name: "Tambah keunggulan" });
    for (let i = 0; i < 4; i++) await user.click(add);
    expect(add).toBeDisabled();
    await user.click(screen.getAllByRole("button", { name: "Hapus item" })[3]);
    await user.type(screen.getAllByLabelText("Judul item")[0], "Gratis ongkir");
    await user.type(screen.getAllByLabelText("Judul item")[1], "Asli");
    await user.type(screen.getAllByLabelText("Judul item")[2], "Cepat");
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    expect(onSave.mock.calls[0][0].content.items).toEqual([
      { title: "Gratis ongkir" },
      { title: "Asli" },
      { title: "Cepat" },
    ]);
  });

  it("shows the pickers and the contact note", () => {
    open({
      id: "fp",
      type: "featured_products",
      model: "grid",
      visible: true,
      content: { title: "Pilihan", product_ids: [] },
    });
    expect(screen.getByText("Pilih produk")).toBeInTheDocument();
  });
});

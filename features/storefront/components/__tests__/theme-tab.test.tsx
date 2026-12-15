import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { fakeEditor } from "@/test-utils/fixtures/editor";
import { DRAFT, THEMES, VIEW } from "@/test-utils/fixtures/storefront";

vi.mock("../media-field", () => ({
  MediaField: ({ label }: { label: string }) => <p>{label}</p>,
}));

const { ThemeTab } = await import("../theme-tab");

const user = userEvent.setup();

describe("ThemeTab", () => {
  it("picks an unlocked theme without touching the shop's colour", async () => {
    const editor = fakeEditor();
    const themes = THEMES.map((t) => ({ ...t, locked: false }));
    render(<ThemeTab editor={editor} view={{ ...VIEW, themes }} media={{}} />);
    await user.click(screen.getByRole("radio", { name: "Elegan" }));
    expect(editor.setTheme).toHaveBeenCalledTimes(1);
    expect(editor.setTheme).toHaveBeenCalledWith({ preset: "elegan" });
  });

  it("lists a custom theme by the name the API gives it", async () => {
    const editor = fakeEditor();
    const mine = { ...THEMES[0], id: "toko-ani", name: "Toko Ani", custom: true };
    render(<ThemeTab editor={editor} view={{ ...VIEW, themes: [...THEMES, mine] }} media={{}} />);
    expect(screen.getByText("Tema khusus")).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Toko Ani" }));
    expect(editor.setTheme).toHaveBeenCalledWith({ preset: "toko-ani" });
  });

  it("takes the theme's colour only when asked", async () => {
    const editor = fakeEditor({ ...DRAFT, theme: { ...DRAFT.theme, preset: "minimal" } });
    render(<ThemeTab editor={editor} view={VIEW} media={{}} />);
    await user.click(screen.getByRole("button", { name: "Pakai warna tema" }));
    const { brand_color } = THEMES[3];
    expect(editor.setTheme).toHaveBeenCalledExactlyOnceWith({ brand_color });
    expect(screen.getByLabelText("Warna utama")).toHaveValue(brand_color);
  });

  it("offers no theme colour when the shop already has it, or the theme is gone", () => {
    const { unmount } = render(
      <ThemeTab
        editor={fakeEditor({
          ...DRAFT,
          theme: { ...DRAFT.theme, brand_color: THEMES[0].brand_color.toUpperCase() },
        })}
        view={VIEW}
        media={{}}
      />
    );
    expect(screen.queryByRole("button", { name: "Pakai warna tema" })).not.toBeInTheDocument();
    unmount();
    const gone = fakeEditor({ ...DRAFT, theme: { ...DRAFT.theme, preset: "tema-lama" } });
    render(<ThemeTab editor={gone} view={VIEW} media={{}} />);
    expect(screen.queryByRole("button", { name: "Pakai warna tema" })).not.toBeInTheDocument();
    expect(screen.queryByRole("radio", { name: "Segar" })).not.toBeChecked();
  });

  it("locks presets outside the plan", () => {
    render(<ThemeTab editor={fakeEditor()} view={VIEW} media={{}} />);
    expect(screen.getByRole("radio", { name: /Hangat/ })).toBeDisabled();
    expect(screen.getByRole("radio", { name: /Segar/ })).toBeEnabled();
    expect(screen.getAllByText("Tersedia di paket lebih tinggi")).toHaveLength(3);
  });

  it("keeps a locked preset the draft already uses", () => {
    const editor = fakeEditor({ ...DRAFT, theme: { ...DRAFT.theme, preset: "minimal" } });
    render(<ThemeTab editor={editor} view={VIEW} media={{}} />);
    expect(screen.getByRole("radio", { name: /Minimal/ })).toBeChecked();
  });

  it("accepts only #RRGGBB colours", async () => {
    const editor = fakeEditor();
    render(<ThemeTab editor={editor} view={VIEW} media={{}} />);
    const input = screen.getByLabelText("Warna utama");
    await user.clear(input);
    await user.type(input, "#12");
    expect(screen.getByText("Format warna #RRGGBB")).toBeInTheDocument();
    expect(editor.setTheme).not.toHaveBeenCalled();
    await user.type(input, "3456");
    expect(editor.setTheme).toHaveBeenLastCalledWith({ brand_color: "#123456" });
    await user.click(screen.getByRole("button", { name: "Warna #7c3aed" }));
    expect(editor.setTheme).toHaveBeenLastCalledWith({ brand_color: "#7c3aed" });
  });

  it("sets the mode and the tagline", async () => {
    const editor = fakeEditor();
    render(<ThemeTab editor={editor} view={VIEW} media={{}} />);
    await user.click(screen.getByRole("radio", { name: "Gelap" }));
    expect(editor.setTheme).toHaveBeenCalledWith({ mode: "dark" });
    await user.type(screen.getByLabelText("Slogan"), "K");
    expect(editor.setBrand).toHaveBeenLastCalledWith({ tagline: "K" });
    expect(screen.getByText("Logo")).toBeInTheDocument();
    expect(screen.getByText("Favicon")).toBeInTheDocument();
  });

  it("turns the announcement on and off", async () => {
    const editor = fakeEditor({
      ...DRAFT,
      brand: { announcement: { text: "Gratis ongkir" } },
    });
    render(<ThemeTab editor={editor} view={VIEW} media={{}} />);
    expect(screen.getByLabelText("Teks pengumuman")).toHaveValue("Gratis ongkir");
    await user.click(screen.getByRole("switch", { name: "Pengumuman" }));
    expect(editor.setBrand).toHaveBeenLastCalledWith({ announcement: undefined });
  });

  it("starts an announcement when switched on", async () => {
    const editor = fakeEditor();
    render(<ThemeTab editor={editor} view={VIEW} media={{}} />);
    expect(screen.queryByLabelText("Teks pengumuman")).not.toBeInTheDocument();
    await user.click(screen.getByRole("switch", { name: "Pengumuman" }));
    expect(editor.setBrand).toHaveBeenLastCalledWith({ announcement: { text: "" } });
  });
});

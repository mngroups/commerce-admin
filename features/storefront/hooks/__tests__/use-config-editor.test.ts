import { SECTION_MODELS } from "@mono/commerce";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DRAFT } from "@/test-utils/fixtures/storefront";

import { useConfigEditor } from "../use-config-editor";

const ids = (r: { current: ReturnType<typeof useConfigEditor> }) =>
  r.current.config.home.sections.map((s) => s.id);

describe("useConfigEditor", () => {
  it("moves sections between neighbours and not past the ends", () => {
    const { result } = renderHook(() => useConfigEditor(DRAFT));
    expect(ids(result)).toEqual(["hero", "new-arrivals"]);
    act(() => result.current.moveSection("hero", 1));
    expect(ids(result)).toEqual(["new-arrivals", "hero"]);
    act(() => result.current.moveSection("hero", 1));
    expect(ids(result)).toEqual(["new-arrivals", "hero"]);
    act(() => result.current.moveSection("new-arrivals", -1));
    expect(ids(result)).toEqual(["new-arrivals", "hero"]);
  });

  it("toggles, adds with unique ids and removes sections", () => {
    const { result } = renderHook(() => useConfigEditor(DRAFT));
    act(() => result.current.toggleSection("hero"));
    expect(result.current.config.home.sections[0].visible).toBe(false);
    act(() => result.current.addSection("usp"));
    act(() => result.current.addSection("usp"));
    expect(ids(result)).toEqual(["hero", "new-arrivals", "usp", "usp-2"]);
    act(() => result.current.removeSection("usp"));
    expect(ids(result)).toEqual(["hero", "new-arrivals", "usp-2"]);
  });

  it("is dirty after an edit and clean after markSaved", () => {
    const { result } = renderHook(() => useConfigEditor(DRAFT));
    expect(result.current.dirty).toBe(false);
    act(() => result.current.setTheme({ preset: "elegan" }));
    expect(result.current.dirty).toBe(true);
    act(() => result.current.markSaved(result.current.config));
    expect(result.current.dirty).toBe(false);
    expect(DRAFT.theme.preset).toBe("segar");
  });

  it("keeps edits made while a save was in flight", () => {
    const { result } = renderHook(() => useConfigEditor(DRAFT));
    act(() => result.current.setTheme({ preset: "elegan" }));
    const sent = result.current.config;
    act(() => result.current.setTheme({ preset: "hangat" }));
    act(() => result.current.markSaved(sent));
    expect(result.current.config.theme.preset).toBe("hangat");
    expect(result.current.dirty).toBe(true);
  });

  it("explains problems in Indonesian", () => {
    const { result } = renderHook(() => useConfigEditor(DRAFT));
    act(() => result.current.setBrand({ announcement: { text: "" } }));
    act(() => result.current.setFooter({ socials: { whatsapp: "123" } }));
    const res = result.current.validate();
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.errors.brand).toBe("Teks pengumuman wajib diisi");
    expect(res.errors.footer).toBe("Nomor WhatsApp tidak valid");
  });

  it("drops cleared brand and footer fields", () => {
    const { result } = renderHook(() => useConfigEditor(DRAFT));
    act(() => result.current.setBrand({ tagline: "Kopi enak" }));
    act(() => result.current.setBrand({ tagline: undefined }));
    expect("tagline" in result.current.config.brand).toBe(false);
  });

  it("validates per section", () => {
    const { result } = renderHook(() => useConfigEditor(DRAFT));
    act(() =>
      result.current.updateSection("hero", {
        id: "hero",
        type: "hero",
        model: "split",
        visible: true,
        content: { title: "Halo" },
      })
    );
    const res = result.current.validate();
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.errors.hero).toBe("Model hero ini membutuhkan gambar");
  });

  it("validates a good config", () => {
    const { result } = renderHook(() => useConfigEditor(DRAFT));
    const res = result.current.validate();
    expect(res).toEqual({ ok: true, config: DRAFT });
  });

  it("keys theme, brand and footer errors by area", () => {
    const { result } = renderHook(() => useConfigEditor(DRAFT));
    act(() => result.current.setTheme({ brand_color: "#12" }));
    act(() => result.current.setFooter({ socials: { whatsapp: "0812" } }));
    const res = result.current.validate();
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(Object.keys(res.errors).sort()).toEqual(["footer", "theme"]);
  });

  it("can save a section right after it is added", () => {
    const { result } = renderHook(() => useConfigEditor(DRAFT));
    act(() => result.current.addSection("testimonials"));
    const s = result.current.savable();
    expect(s.errors).toEqual({});
    expect(s.config?.home.sections.map((x) => x.id)).toContain("testimonials");
    expect(result.current.unsaved).toBe(true);
  });

  it("adds one section of every type the homepage lacks", () => {
    const { result } = renderHook(() => useConfigEditor(DRAFT));
    act(() => result.current.addMissingSections());
    const { sections } = result.current.config.home;
    expect(sections.slice(0, 2)).toEqual(DRAFT.home.sections);
    expect(sections.map((s) => s.type).sort()).toEqual(Object.keys(SECTION_MODELS).sort());
    const before = result.current.config;
    act(() => result.current.addMissingSections());
    expect(result.current.config).toEqual(before);
  });

  it("has nothing to save while another area is invalid", () => {
    const { result } = renderHook(() => useConfigEditor(DRAFT));
    act(() => result.current.setBrand({ announcement: { text: "" } }));
    expect(result.current.savable().config).toBeNull();
    expect(Object.keys(result.current.savable().errors)).toEqual(["brand"]);
  });

  it("puts every section on the theme's layout, and can go back to another config", () => {
    const { result } = renderHook(() => useConfigEditor(DRAFT));
    act(() => result.current.addSection("contact"));
    act(() => result.current.resetLayouts());
    expect(result.current.config.home.sections.map((s) => s.model)).toEqual([
      "theme",
      "theme",
      "whatsapp_card",
    ]);
    expect(result.current.config.home.sections[0].content).toEqual(DRAFT.home.sections[0].content);
    act(() => result.current.replaceAll(DRAFT));
    expect(result.current.config).toEqual(DRAFT);
    expect(result.current.dirty).toBe(false);
  });
});

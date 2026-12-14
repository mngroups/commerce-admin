import { SECTION_MODELS, type SectionType } from "@mono/commerce";
import { describe, expect, it } from "vitest";

import { newSection } from "../section-defaults";

const TYPES = Object.keys(SECTION_MODELS) as SectionType[];

describe("newSection", () => {
  it.each(TYPES)("starts a %s section", (type) => {
    const s = newSection(type, []);
    expect(s.type).toBe(type);
    expect(s.id).toBe(type.replaceAll("_", "-"));
    expect(s.visible).toBe(true);
    expect(s.model).toBe(type === "hero" ? "minimal" : SECTION_MODELS[type][0]);
  });

  it("numbers a taken id and stays within 40 characters", () => {
    expect(newSection("usp", ["usp"]).id).toBe("usp-2");
    expect(newSection("usp", ["usp", "usp-2"]).id).toBe("usp-3");
    expect(newSection("featured_categories", []).id.length).toBeLessThanOrEqual(40);
  });

  it("gives the hero a title so it saves as is", () => {
    expect(newSection("hero", [])).toMatchObject({ content: { title: "Selamat datang" } });
  });
});

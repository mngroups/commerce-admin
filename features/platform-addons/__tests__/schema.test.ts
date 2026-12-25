import { describe, expect, it } from "vitest";

import { ADDON } from "@/test-utils/fixtures/addon";

import { addonFormSchema, bodyOf, EMPTY_ADDON, QUEUE_FILTERS, valuesOf } from "../schema";

const VALID = valuesOf(ADDON);
const errors = (v: unknown) => {
  const r = addonFormSchema.safeParse(v);
  return r.success ? {} : Object.fromEntries(r.error.issues.map((i) => [i.path[0], i.message]));
};

describe("platform add-on schema", () => {
  it("queue filter defaults to Antre + Dikerjakan", () => {
    expect(QUEUE_FILTERS[0]).toEqual({ value: "queued,in_progress", label: "Antre + Dikerjakan" });
  });

  it("catalog form validates price and code slug", () => {
    expect(errors(VALID)).toEqual({});
    expect(errors({ ...VALID, code: "Setup Iklan" })).toEqual({
      code: "Kode hanya huruf kecil, angka dan tanda hubung",
    });
    expect(errors({ ...VALID, price: "0", active: false })).toEqual({
      price: "Harga harus lebih dari nol",
    });
    // An add-on cannot go on sale without a price.
    expect(errors({ ...VALID, price: "", active: true })).toMatchObject({
      active: "Isi harga dulu sebelum mengaktifkan",
    });
    expect(errors({ ...VALID, name: " " })).toEqual({ name: "Nama wajib diisi" });
  });

  it("round-trips an add-on to the API body", () => {
    expect(VALID.price).toBe("750.000");
    expect(bodyOf({ ...VALID, position: "3" })).toEqual({
      code: ADDON.code,
      name: ADDON.name,
      summary: ADDON.summary,
      description: ADDON.description,
      price: 750_000,
      form_fields: ADDON.form_fields,
      active: true,
      position: 3,
      tagline: ADDON.tagline,
      highlights: ADDON.highlights,
      icon: ADDON.icon,
      color: ADDON.color,
    });
  });

  it("bodyOf trims highlights and drops blank rows", () => {
    const body = bodyOf({
      ...VALID,
      highlights: [{ text: " A " }, { text: "   " }, { text: "B" }],
    });
    expect(body.highlights).toEqual(["A", "B"]);
  });

  it("an 81-char tagline or highlight is refused", () => {
    const long = "x".repeat(81);
    expect(addonFormSchema.safeParse({ ...VALID, tagline: long }).success).toBe(false);
    expect(addonFormSchema.safeParse({ ...VALID, highlights: [{ text: long }] }).success).toBe(
      false
    );
    expect(
      addonFormSchema.safeParse({ ...VALID, highlights: [{ text: "x".repeat(80) }] }).success
    ).toBe(true);
  });

  it("a new add-on starts with one empty point, sparkles and teal", () => {
    expect(EMPTY_ADDON).toMatchObject({
      tagline: "",
      icon: "sparkles",
      color: "teal",
      highlights: [{ text: "" }],
    });
    expect(valuesOf({ ...ADDON, highlights: [] }).highlights).toEqual([{ text: "" }]);
  });
});

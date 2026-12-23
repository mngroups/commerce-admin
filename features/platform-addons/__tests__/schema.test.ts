import { describe, expect, it } from "vitest";

import { ADDON } from "@/test-utils/fixtures/addon";

import { addonFormSchema, bodyOf, QUEUE_FILTERS, valuesOf } from "../schema";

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
    });
  });
});

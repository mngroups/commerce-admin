import { describe, expect, it } from "vitest";

import { contractKeys } from "@/test-utils/contract";
import { ADDON, CATALOG, PURCHASE } from "@/test-utils/fixtures/addon";

import {
  addonSchema,
  answersOf,
  catalogSchema,
  purchaseFormSchema,
  purchaseSchema,
  purchaseTone,
  waLink,
} from "../schema";

describe("add-on schemas mirror the API", () => {
  it("catalog, add-on and purchase", () => {
    expect(Object.keys(catalogSchema.shape).sort()).toEqual(contractKeys("/v1/shop/addons", "get"));
    expect(Object.keys(addonSchema.shape).sort()).toEqual(
      contractKeys("/v1/shop/addons/{code}", "get")
    );
    expect(Object.keys(purchaseSchema.shape).sort()).toEqual(
      contractKeys("/v1/shop/addon-purchases/{id}", "get")
    );
    expect(Object.keys(purchaseSchema.shape).sort()).toEqual(
      contractKeys("/v1/shop/addon-purchases", "get", "items")
    );
    expect(catalogSchema.parse(CATALOG)).toEqual(CATALOG);
    expect(addonSchema.parse(ADDON)).toEqual(ADDON);
    expect(purchaseSchema.parse(PURCHASE)).toEqual(PURCHASE);
  });
});

describe("answersOf", () => {
  it("sends only the add-on's fields, numbers parsed and blanks as null", () => {
    expect(
      answersOf(
        ADDON.form_fields,
        {
          contact_whatsapp: "0812 3456 7890",
          daily_budget: "100.000",
          product_ids: ["prod-1"],
          material_link: " ",
          notes: "",
        },
        ["uploads/x/a.jpg"]
      )
    ).toEqual({
      contact_whatsapp: "0812 3456 7890",
      daily_budget: 100_000,
      product_ids: ["prod-1"],
      attachments: ["uploads/x/a.jpg"],
      material_link: null,
      notes: null,
    });
    expect(answersOf(["notes"], { notes: "Halo", daily_budget: "5" }, [])).toEqual({
      notes: "Halo",
    });
  });
});

describe("purchaseFormSchema", () => {
  const schema = purchaseFormSchema(ADDON.form_fields);
  const ok = { contact_whatsapp: "0812-3456-7890", daily_budget: "50.000", product_ids: ["p"] };

  it("accepts a filled form", () => {
    expect(schema.safeParse(ok).success).toBe(true);
  });

  it.each([
    [{ contact_whatsapp: "12345" }, "Nomor WhatsApp tidak valid"],
    [{ daily_budget: "0" }, "Budget harian harus lebih dari nol"],
    [{ product_ids: [] }, "Pilih minimal satu produk"],
    [{ material_link: "http://drive.test" }, "Link materi harus https"],
  ])("refuses %o", (patch, message) => {
    const res = schema.safeParse({ ...ok, ...patch });
    expect(res.success).toBe(false);
    expect(res.error?.issues[0]?.message).toBe(message);
  });
});

describe("display helpers", () => {
  it("tones and WhatsApp links", () => {
    expect(purchaseTone("awaiting_payment")).toBe("warning");
    expect(purchaseTone("queued")).toBe("info");
    expect(purchaseTone("done")).toBe("success");
    expect(purchaseTone("cancelled")).toBe("default");
    expect(waLink("+6281234567890")).toBe("https://wa.me/6281234567890");
  });
});

describe("addonSchema showcase fields", () => {
  it("an unknown icon or colour falls back", () => {
    const parsed = addonSchema.parse({ ...ADDON, icon: "rocket", color: "green" });
    expect(parsed).toMatchObject({ icon: "sparkles", color: "teal" });
  });

  it("missing tagline or highlights become empty", () => {
    const { tagline: _t, highlights: _h, ...older } = ADDON;
    expect(addonSchema.parse(older)).toMatchObject({ tagline: "", highlights: [] });
  });
});

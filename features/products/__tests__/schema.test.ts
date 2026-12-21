import { describe, expect, it } from "vitest";

import { contractKeys } from "@/test-utils/contract";

import {
  apiProductSchema,
  descriptionExcerpt,
  NO_CATEGORY,
  productFormSchema,
  productListItemSchema,
  stockLevelSchema,
  stockMovementSchema,
  toVariantBody,
} from "../schema";

const keys = (schema: { shape: object }) => Object.keys(schema.shape).sort();

/**
 * Stage 3 fields commerce-api adds in parallel; contract/openapi.json gets them on the next sync.
 * TODO(contract sync): drop this so the detail check is strict again.
 */
const withSeo = (contract: string[]) =>
  [...new Set([...contract, "seo_description", "seo_title"])].sort();

describe("product schemas mirror the API", () => {
  it("list item", () => {
    expect(keys(productListItemSchema)).toEqual(
      contractKeys("/v1/catalog/products", "get", "items")
    );
  });
  it("detail", () => {
    expect(keys(apiProductSchema)).toEqual(
      withSeo(contractKeys("/v1/catalog/products/{id}", "get"))
    );
  });
  it("stock level", () => {
    expect(keys(stockLevelSchema)).toEqual(contractKeys("/v1/stock/adjust", "post"));
  });
  it("stock movement", () => {
    expect(keys(stockMovementSchema)).toEqual(contractKeys("/v1/stock/movements", "get", "items"));
  });
});

const variant = {
  sku: "KAOS-M",
  option_values: [],
  price: "75.000",
  compare_at_price: "",
  weight_grams: "200",
  track_stock: true,
  initial_stock: "10",
};
const form = {
  name: "Kaos Polos",
  description: "",
  category_id: null,
  status: "draft" as const,
  option_names: [],
  variants: [variant],
};

const messages = (input: unknown) =>
  productFormSchema.safeParse(input).error?.issues.map((i) => i.message) ?? [];

describe("productFormSchema", () => {
  it("parses typed rupiah and integers", () => {
    expect(productFormSchema.parse(form).variants[0]).toEqual({
      sku: "KAOS-M",
      option_values: [],
      price: 75000,
      compare_at_price: null,
      weight_grams: 200,
      track_stock: true,
      initial_stock: 10,
    });
  });

  it("requires a name", () => {
    expect(messages({ ...form, name: "  " })).toContain("Nama produk wajib diisi");
  });

  it("rejects duplicate SKUs", () => {
    expect(messages({ ...form, variants: [variant, { ...variant }] })).toContain(
      "SKU tidak boleh sama"
    );
  });

  it("rejects a compare-at price not above the price", () => {
    expect(messages({ ...form, variants: [{ ...variant, compare_at_price: "75.000" }] })).toContain(
      "Harga coret harus lebih besar dari harga"
    );
  });

  it("rejects a decimal price", () => {
    expect(messages({ ...form, variants: [{ ...variant, price: "12,5" }] })).toContain(
      "Masukkan angka rupiah"
    );
  });

  it("needs a value for every option name", () => {
    expect(
      messages({
        ...form,
        option_names: ["Ukuran"],
        variants: [{ ...variant, option_values: [" "] }],
      })
    ).toContain("Isi nilai Ukuran");
  });

  it("allows at most two option names", () => {
    expect(messages({ ...form, option_names: ["A", "B", "C"] })).toContain("Maksimal 2 jenis opsi");
  });

  it("maps the no-category choice to null", () => {
    expect(productFormSchema.parse({ ...form, category_id: NO_CATEGORY }).category_id).toBeNull();
    expect(productFormSchema.parse({ ...form, category_id: "c1" }).category_id).toBe("c1");
    const mall = (v: string | undefined) =>
      productFormSchema.parse({ ...form, platform_category_id: v }).platform_category_id;
    expect(mall(NO_CATEGORY)).toBeNull();
    expect(mall(undefined)).toBeNull();
    expect(mall("m2")).toBe("m2");
  });

  it("builds the API body of a row from the option names", () => {
    const row = productFormSchema.parse({
      ...form,
      option_names: ["Warna", "Ukuran"],
      variants: [{ ...variant, option_values: [" Hitam ", "M"] }],
    }).variants[0];
    expect(toVariantBody(row, ["Warna", "Ukuran"])).toEqual({
      sku: "KAOS-M",
      options: { Warna: "Hitam", Ukuran: "M" },
      price: 75000,
      compare_at_price: null,
      weight_grams: 200,
      track_stock: true,
      initial_stock: 10,
    });
    expect(toVariantBody({ ...row, id: "v1" }, [])).not.toHaveProperty("initial_stock");
  });

  it("treats an empty initial stock as zero and keeps a variant id", () => {
    const parsed = productFormSchema.parse({
      ...form,
      variants: [{ ...variant, id: "v1", initial_stock: "" }],
    });
    expect(parsed.variants[0]).toMatchObject({ id: "v1", initial_stock: 0 });
  });
});

describe("product SEO fields", () => {
  it("are null when the API leaves them out, and read when it sends them", () => {
    const api = {
      id: "p1",
      slug: "kaos",
      name: "Kaos",
      description: "",
      category_id: null,
      platform_category_id: null,
      status: "active",
      variants: [],
      media: [],
      created_at: "2026-12-10T00:00:00Z",
      updated_at: "2026-12-10T00:00:00Z",
    };
    expect(apiProductSchema.parse(api)).toMatchObject({ seo_title: null, seo_description: null });
    expect(apiProductSchema.parse({ ...api, seo_title: "Judul" }).seo_title).toBe("Judul");
  });

  it("trims, turns empty into null and caps at 70 / 160", () => {
    const parse = (v: object) => productFormSchema.safeParse({ ...form, ...v });
    expect(parse({}).data).toMatchObject({ seo_title: null, seo_description: null });
    expect(parse({ seo_title: "  ", seo_description: "" }).data).toMatchObject({
      seo_title: null,
      seo_description: null,
    });
    expect(parse({ seo_title: " Judul " }).data?.seo_title).toBe("Judul");
    expect(parse({ seo_title: "x".repeat(70) }).success).toBe(true);
    expect(messages({ ...form, seo_title: "x".repeat(71) })).toEqual(["Maksimal 70 karakter"]);
    expect(parse({ seo_description: "x".repeat(160) }).success).toBe(true);
    expect(messages({ ...form, seo_description: "x".repeat(161) })).toEqual([
      "Maksimal 160 karakter",
    ]);
  });

  it("excerpts the description as the automatic meta description", () => {
    expect(descriptionExcerpt("<p>Katun</p>\n\n<b>combed</b>  30s")).toBe("Katun combed 30s");
    expect(descriptionExcerpt("")).toBe("");
    const long = descriptionExcerpt("kata ".repeat(50));
    expect(long).toHaveLength(160);
    expect(long.endsWith("…")).toBe(true);
  });
});

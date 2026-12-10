import { describe, expect, it } from "vitest";

import { contractKeys } from "@/test-utils/contract";

import {
  apiProductSchema,
  productFormSchema,
  productListItemSchema,
  stockLevelSchema,
  stockMovementSchema,
} from "../schema";

const keys = (schema: { shape: object }) => Object.keys(schema.shape).sort();

describe("product schemas mirror the API", () => {
  it("list item", () => {
    expect(keys(productListItemSchema)).toEqual(
      contractKeys("/v1/catalog/products", "get", "items")
    );
  });
  it("detail", () => {
    expect(keys(apiProductSchema)).toEqual(contractKeys("/v1/catalog/products/{id}", "get"));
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
  options: {},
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
      options: {},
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
      messages({ ...form, option_names: ["Ukuran"], variants: [{ ...variant, options: {} }] })
    ).toContain("Isi nilai Ukuran");
  });

  it("allows at most two option names", () => {
    expect(messages({ ...form, option_names: ["A", "B", "C"] })).toContain("Maksimal 2 jenis opsi");
  });

  it("treats an empty initial stock as zero and keeps a variant id", () => {
    const parsed = productFormSchema.parse({
      ...form,
      variants: [{ ...variant, id: "v1", initial_stock: "" }],
    });
    expect(parsed.variants[0]).toMatchObject({ id: "v1", initial_stock: 0 });
  });
});

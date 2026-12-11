import { beforeEach, describe, expect, it, vi } from "vitest";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));
vi.mock("@/lib/env", () => ({ mediaUrl: (key: string) => `https://cdn.test/${key}` }));

const actions = await import("../products.actions");

const product = {
  id: "p1",
  slug: "kaos",
  name: "Kaos",
  description: "",
  category_id: null,
  status: "active",
  variants: [],
  media: [
    { id: "m2", s3_key: "uploads/b/2.png", alt: "", position: 1 },
    { id: "m1", s3_key: "uploads/a/1.png", alt: "", position: 0 },
  ],
  created_at: "",
  updated_at: "",
};

describe("product actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiData.mockResolvedValue(product);
  });

  const call = () => apiData.mock.calls[0].slice(0, 2);

  it("lists with filters as query params", async () => {
    apiData.mockResolvedValue({ items: [], total: 0 });
    await actions.listProductsAction({ page: 2, page_size: 20, search: "kaos", status: "active" });
    expect(call()).toEqual([
      "/v1/catalog/products",
      { method: "GET", params: { page: 2, page_size: 20, search: "kaos", status: "active" } },
    ]);
  });

  it("lists each product with its cover's public URL, or null", async () => {
    apiData.mockResolvedValue({
      items: [
        { id: "p1", cover_s3_key: "uploads/a/1.png" },
        { id: "p2", cover_s3_key: null },
      ],
      total: 2,
    });
    const result = await actions.listProductsAction({ page: 1, page_size: 20 });
    expect(result.items.map((p) => [p.id, p.cover_url])).toEqual([
      ["p1", "https://cdn.test/uploads/a/1.png"],
      ["p2", null],
    ]);
  });

  it("reads a product with media URLs, ordered by position", async () => {
    const result = await actions.getProductAction("p/1");
    expect(call()).toEqual(["/v1/catalog/products/p%2F1", { method: "GET" }]);
    expect(result.media.map((m) => [m.id, m.url])).toEqual([
      ["m1", "https://cdn.test/uploads/a/1.png"],
      ["m2", "https://cdn.test/uploads/b/2.png"],
    ]);
  });

  it.each([
    [
      "create",
      () => actions.createProductAction({ name: "Kaos", variants: [] } as never),
      "/v1/catalog/products",
      "POST",
      { name: "Kaos", variants: [] },
    ],
    [
      "update",
      () => actions.updateProductAction("p1", { name: "Baru" }),
      "/v1/catalog/products/p1",
      "PATCH",
      { name: "Baru" },
    ],
    [
      "replace variants",
      () => actions.replaceVariantsAction("p1", []),
      "/v1/catalog/products/p1/variants",
      "PUT",
      { variants: [] },
    ],
    [
      "add media",
      () => actions.addMediaAction("p1", { s3_key: "uploads/x/a.png", alt: "" }),
      "/v1/catalog/products/p1/media",
      "POST",
      { s3_key: "uploads/x/a.png", alt: "" },
    ],
    [
      "reorder media",
      () => actions.reorderMediaAction("p1", ["m2", "m1"]),
      "/v1/catalog/products/p1/media/order",
      "PUT",
      { ids: ["m2", "m1"] },
    ],
  ])(
    "%s sends a JSON body and returns the product with URLs",
    async (_n, run, path, method, body) => {
      const result = await run();
      expect(result).toMatchObject({ ok: true });
      const [p, init] = call();
      expect(p).toBe(path);
      expect(init).toMatchObject({ method });
      expect(JSON.parse(init.body)).toEqual(body);
      if (result.ok) expect(result.data.media[0]?.url).toBe("https://cdn.test/uploads/a/1.png");
    }
  );

  it("deletes media and archives a product", async () => {
    await actions.deleteMediaAction("p1", "m1");
    expect(call()).toEqual(["/v1/catalog/products/p1/media/m1", { method: "DELETE" }]);
    apiData.mockClear();
    apiData.mockResolvedValue(null);
    expect(await actions.archiveProductAction("p1")).toEqual({ ok: true, data: null });
    expect(call()).toEqual(["/v1/catalog/products/p1", { method: "DELETE" }]);
  });

  it("adjusts stock and lists movements", async () => {
    apiData.mockResolvedValue({ variant_id: "v1", on_hand: 5, reserved: 0, available: 5 });
    const body = { variant_id: "v1", type: "adjust" as const, qty: -2, note: "rusak" };
    expect(await actions.adjustStockAction(body)).toMatchObject({ ok: true });
    expect(call()[0]).toBe("/v1/stock/adjust");
    expect(JSON.parse(apiData.mock.calls[0][1].body)).toEqual(body);
    apiData.mockClear();
    apiData.mockResolvedValue({ items: [], total: 0 });
    await actions.listMovementsAction({ variant_id: "v1", page: 1, page_size: 20 });
    expect(call()).toEqual([
      "/v1/stock/movements",
      { method: "GET", params: { variant_id: "v1", page: 1, page_size: 20 } },
    ]);
  });

  it("presigns an upload and hands the s3 key to the queue as its upload id", async () => {
    apiData.mockResolvedValue({
      upload_uuid: "u1",
      s3_key: "uploads/u1/foto.png",
      presign_url: "https://s3.test/bucket",
      fields: { key: "uploads/u1/foto.png" },
    });
    const result = await actions.presignMediaAction({
      name: "foto.png",
      type: "image/png",
      size: 9,
    });
    expect(JSON.parse(apiData.mock.calls[0][1].body)).toEqual({
      filename: "foto.png",
      content_type: "image/png",
      size: 9,
    });
    expect(result).toMatchObject({
      ok: true,
      data: { uploadId: "uploads/u1/foto.png", url: "https://s3.test/bucket" },
    });
  });

  it("refuses a presign without an s3 key", async () => {
    apiData.mockResolvedValue({ upload_uuid: "u1", s3_key: null, presign_url: "https://s3.test" });
    const result = await actions.presignMediaAction({ name: "a.png", type: "image/png", size: 1 });
    expect(result).toMatchObject({ ok: false, error: { message: "Gagal menyiapkan unggahan" } });
  });

  it("keeps the API's refusal message on a mutation", async () => {
    const { ApiError } = await import("@mono/auth");
    apiData.mockRejectedValue(new ApiError("SKU sudah dipakai", 409, 409));
    expect(await actions.replaceVariantsAction("p1", [])).toMatchObject({
      ok: false,
      error: { message: "SKU sudah dipakai", status: 409 },
    });
  });
});

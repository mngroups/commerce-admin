import { beforeEach, describe, expect, it, vi } from "vitest";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));
vi.mock("@/lib/env", () => ({ mediaUrl: (key: string) => `https://cdn.test/${key}` }));

const { listStockLevelsAction } = await import("../stock.actions");

const row = (cover: string | null) => ({
  variant_id: "v1",
  product_id: "p1",
  product_name: "Kaos",
  product_status: "active",
  sku: "kaos-m",
  options: { Ukuran: "M" },
  track_stock: true,
  on_hand: 3,
  reserved: 1,
  available: 2,
  cover_s3_key: cover,
});

describe("listStockLevelsAction", () => {
  beforeEach(() => vi.clearAllMocks());

  it("passes the params and adds each row's photo URL", async () => {
    apiData.mockResolvedValue({ items: [row("uploads/k.png"), row(null)], total: 2 });
    const res = await listStockLevelsAction({ page: 2, page_size: 20, filter: "low" });
    expect(apiData).toHaveBeenCalledWith(
      "/v1/stock/levels",
      { method: "GET", params: { page: 2, page_size: 20, filter: "low" } },
      expect.anything()
    );
    expect(res.items.map((i) => i.cover_url)).toEqual(["https://cdn.test/uploads/k.png", null]);
    expect(res.total).toBe(2);
  });
});

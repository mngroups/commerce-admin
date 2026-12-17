import { ApiError } from "@mono/auth";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SESETAN } from "@/test-utils/fixtures/region";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));

const { regionListSchema, regionSummary, savedSummary } = await import("../schema");
const { searchRegionsAction } = await import("../actions/regions.actions");

describe("regions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("reads the API's item shape", () => {
    expect(regionListSchema.parse({ items: [SESETAN] }).items).toEqual([SESETAN]);
    expect(() => regionListSchema.parse({ items: [{ code: "1" }] })).toThrow();
  });

  it("searches with the text escaped and answers the items", async () => {
    apiData.mockResolvedValue({ items: [SESETAN] });
    expect(await searchRegionsAction("sesetan & co")).toEqual({ ok: true, data: [SESETAN] });
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual([
      "/v1/regions?q=sesetan%20%26%20co",
      { method: "GET" },
    ]);
  });

  it("keeps the API's message on failure", async () => {
    apiData.mockRejectedValue(new ApiError("Pencarian terlalu panjang", 422, 422));
    const result = await searchRegionsAction("x".repeat(101));
    expect(result).toMatchObject({ ok: false, error: { message: "Pencarian terlalu panjang" } });
  });

  it("summarises a pick and a saved address", () => {
    expect(regionSummary(SESETAN)).toBe("Sesetan, Denpasar Selatan, Kota Denpasar, Bali 80223");
    expect(
      savedSummary({
        district: "Denpasar Barat",
        city: "Denpasar",
        province: "Bali",
        postal_code: "80113",
      })
    ).toBe("Denpasar Barat, Denpasar, Bali 80113");
    expect(savedSummary({ postal_code: "90111" })).toBe("90111");
    expect(savedSummary({})).toBeNull();
  });
});

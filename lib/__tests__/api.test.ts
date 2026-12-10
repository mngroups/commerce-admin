import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const apiClient = vi.fn();
vi.mock("@/lib/session", () => ({ apiClient }));

const { apiData } = await import("../api");

describe("apiData", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns the data of a success envelope, validated by the schema", async () => {
    apiClient.mockResolvedValue({ success: true, message: "ok", code: 200, data: { n: 1 } });
    expect(await apiData("/v1/x", { method: "GET" }, z.object({ n: z.number() }))).toEqual({
      n: 1,
    });
    const [path, init, schema] = apiClient.mock.calls[0];
    expect(path).toBe("/v1/x");
    expect(init).toEqual({ method: "GET" });
    expect(
      schema.safeParse({ success: true, message: "", code: 200, data: { n: "x" } }).success
    ).toBe(false);
  });

  it("throws an ApiError carrying the API's message and status", async () => {
    apiClient.mockResolvedValue({
      success: false,
      message: "Stok habis: kembalikan dana",
      code: 409,
      data: null,
    });
    await expect(apiData("/v1/x", { method: "POST" }, z.null())).rejects.toMatchObject({
      message: "Stok habis: kembalikan dana",
      status: 409,
    });
  });
});

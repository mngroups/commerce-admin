import { cookies } from "next/headers";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const apiClient = vi.fn();
vi.mock("@/lib/session", () => ({ apiClient }));

const { apiData } = await import("../api");

/** The request's cookies: only the active shop, when given. */
function activeShop(id: string | undefined) {
  const get = (name: string) => (name === "mc_active_shop" && id ? { value: id } : undefined);
  vi.mocked(cookies).mockReturnValue({ get } as never);
}
const OK = { success: true, message: "ok", code: 200, data: null };

describe("apiData", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    activeShop(undefined);
  });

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

  it("names the active shop on every seller call", async () => {
    activeShop("s-2");
    apiClient.mockResolvedValue(OK);
    await apiData("/v1/orders?page=1", { method: "GET" }, z.null());
    await apiData("/v1/shop/brand", { method: "GET", headers: { "x-trace": "1" } }, z.null());
    expect(apiClient.mock.calls[0][1]).toEqual({
      method: "GET",
      headers: { "x-omza-shop": "s-2" },
    });
    expect(apiClient.mock.calls[1][1].headers).toEqual({ "x-trace": "1", "x-omza-shop": "s-2" });
  });

  it("leaves the shop out of the shop list and the operator routes", async () => {
    activeShop("s-2");
    apiClient.mockResolvedValue(OK);
    await apiData("/v1/shop/mine", { method: "GET" }, z.null());
    await apiData("/v1/platform/shops?page=1", { method: "GET" }, z.null());
    expect(apiClient.mock.calls[0][1]).toEqual({ method: "GET" });
    expect(apiClient.mock.calls[1][1]).toEqual({ method: "GET" });
  });

  it("sends no shop while none is chosen", async () => {
    apiClient.mockResolvedValue(OK);
    await apiData("/v1/orders", { method: "GET" }, z.null());
    expect(apiClient.mock.calls[0][1]).toEqual({ method: "GET" });
  });
});

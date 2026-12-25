import { beforeEach, describe, expect, it, vi } from "vitest";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));

const actions = await import("../actions/shop-owners.actions");
const call = () => apiData.mock.calls[0].slice(0, 2);

describe("shop owner actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiData.mockResolvedValue({});
  });

  it("reads the owners", async () => {
    await actions.listShopOwnersAction("s 1");
    expect(call()).toEqual(["/v1/platform/shops/s%201/owners", { method: "GET" }]);
  });

  it("adds an owner", async () => {
    const body = { email: "budi@contoh.id", name: "Budi" };
    expect(await actions.addShopOwnerAction("s1", body)).toEqual({ ok: true, data: {} });
    expect(call()).toEqual([
      "/v1/platform/shops/s1/owners",
      { method: "POST", body: JSON.stringify(body) },
    ]);
  });

  it("revokes an owner", async () => {
    await actions.removeShopOwnerAction("s1", "u/1");
    expect(call()).toEqual(["/v1/platform/shops/s1/owners/u%2F1", { method: "DELETE" }]);
  });
});

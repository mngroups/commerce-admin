import { cookies } from "next/headers";
import { beforeEach, describe, expect, it, vi } from "vitest";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));

const { getActiveShop, listMyShops } = await import("../active-shop");

import type { MyShop } from "../schema";

const A: MyShop = { id: "s-a", name: "Toko A", slug: "toko-a", logo_url: null };
const B: MyShop = { id: "s-b", name: "Toko B", slug: "toko-b", logo_url: "https://cdn.test/b.png" };

function saved(id: string | undefined) {
  const get = (name: string) => (name === "mc_active_shop" && id ? { value: id } : undefined);
  vi.mocked(cookies).mockReturnValue({ get } as never);
}
function mine(items: MyShop[], orgWide = false) {
  apiData.mockResolvedValue({ items, org_wide: orgWide });
}

describe("getActiveShop", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    saved(undefined);
  });

  it("asks the API for the member's shops", async () => {
    mine([A]);
    await listMyShops();
    expect(apiData).toHaveBeenCalledWith("/v1/shop/mine", { method: "GET" }, expect.anything());
  });

  it("keeps the saved shop when it is one of the member's", async () => {
    saved("s-b");
    mine([A, B], true);
    expect(await getActiveShop()).toEqual({ shop: B, shops: [A, B], orgWide: true });
  });

  it("drops a saved shop the member cannot open", async () => {
    saved("s-other-org");
    mine([A, B]);
    expect(await getActiveShop()).toEqual({ shop: null, shops: [A, B], orgWide: false });
  });

  it("uses the only shop when none (or a stale one) is saved", async () => {
    mine([A]);
    expect((await getActiveShop()).shop).toEqual(A);
    saved("s-gone");
    expect((await getActiveShop()).shop).toEqual(A);
  });

  it("has no shop for a member without one, nor while several wait for a pick", async () => {
    mine([]);
    expect(await getActiveShop()).toEqual({ shop: null, shops: [], orgWide: false });
    mine([A, B]);
    expect((await getActiveShop()).shop).toBeNull();
  });
});

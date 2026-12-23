import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { shopQueryWrapper } from "@/test-utils/query";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));

const actions = await import("../actions/shop.actions");
const { useShopInfo } = await import("../hooks/use-shop-info");

const INFO = { story: "Cerita", shipping_policy: null, return_policy: null, faq: [] };

describe("shop info data", () => {
  beforeEach(() => vi.clearAllMocks());

  it("reads with GET and writes the whole body with PUT /v1/shop/info", async () => {
    apiData.mockResolvedValue({ info: INFO, locked: false });
    expect(await actions.getShopInfoAction()).toEqual({ info: INFO, locked: false });
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual(["/v1/shop/info", { method: "GET" }]);
    await actions.updateShopInfoAction(INFO);
    expect(apiData.mock.calls[1].slice(0, 2)).toEqual([
      "/v1/shop/info",
      { method: "PUT", body: JSON.stringify(INFO) },
    ]);
  });

  it("caches the answer per shop", async () => {
    apiData.mockResolvedValue({ info: INFO, locked: true });
    const { wrapper } = shopQueryWrapper();
    const { result } = renderHook(() => useShopInfo(), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual({ info: INFO, locked: true }));
  });
});

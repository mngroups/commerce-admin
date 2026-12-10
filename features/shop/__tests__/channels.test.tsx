import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { contractKeys } from "@/test-utils/contract";
import { shopQueryWrapper } from "@/test-utils/query";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));

const { channelSchema } = await import("../schema");
const { listChannelsAction } = await import("../actions/shop.actions");
const { useChannels } = await import("../hooks/use-channels");

const CH = { id: "ch1", type: "own_store", name: "Toko", status: "active", stock_buffer: 0 };

describe("shop channels", () => {
  it("mirrors the API", () => {
    expect(Object.keys(channelSchema.shape).sort()).toEqual(
      contractKeys("/v1/shop/channels", "get", "items")
    );
  });

  it("lists the shop's channels under the shop key", async () => {
    apiData.mockResolvedValue({ items: [CH] });
    expect(await listChannelsAction()).toEqual([CH]);
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual(["/v1/shop/channels", { method: "GET" }]);
    const { qc, wrapper } = shopQueryWrapper();
    const { result } = renderHook(() => useChannels(), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual([CH]));
    expect(qc.getQueryData(["shop", "s1", "channels"])).toEqual([CH]);
  });
});

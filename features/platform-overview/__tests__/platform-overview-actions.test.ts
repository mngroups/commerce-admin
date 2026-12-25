import { describe, expect, it, vi } from "vitest";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));

const { getPlatformOverviewAction } = await import("../actions/platform-overview.actions");

describe("platform overview actions", () => {
  it("reads the overview", async () => {
    apiData.mockResolvedValue({ total_shops: 1 });
    expect(await getPlatformOverviewAction()).toEqual({ total_shops: 1 });
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual(["/v1/platform/overview", { method: "GET" }]);
  });
});

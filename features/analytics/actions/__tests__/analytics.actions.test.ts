import { beforeEach, describe, expect, it, vi } from "vitest";

import type { AnalyticsRange } from "../../schema";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));

const { getAnalyticsAction } = await import("../analytics.actions");

describe("analytics actions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("reads the range asked for", async () => {
    apiData.mockResolvedValue({ range: 7 });
    expect(await getAnalyticsAction(7)).toEqual({ range: 7 });
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual(["/v1/analytics?range=7", { method: "GET" }]);
  });

  it("falls back to 30 days for a range the API does not take", async () => {
    apiData.mockResolvedValue({});
    await getAnalyticsAction(14 as AnalyticsRange);
    expect(apiData.mock.calls[0][0]).toBe("/v1/analytics?range=30");
  });
});

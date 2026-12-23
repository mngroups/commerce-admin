import { beforeEach, describe, expect, it, vi } from "vitest";

import type { AnalyticsRange } from "@/features/analytics/schema";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));

const { getAdsReportAction } = await import("../ads.actions");

describe("ads actions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("reads the range asked for", async () => {
    apiData.mockResolvedValue({ range: 7 });
    expect(await getAdsReportAction(7)).toEqual({ range: 7 });
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual([
      "/v1/analytics/ads?range=7",
      { method: "GET" },
    ]);
  });

  it("falls back to 30 days for a range the API does not take", async () => {
    apiData.mockResolvedValue({});
    await getAdsReportAction(14 as AnalyticsRange);
    expect(apiData.mock.calls[0][0]).toBe("/v1/analytics/ads?range=30");
  });
});

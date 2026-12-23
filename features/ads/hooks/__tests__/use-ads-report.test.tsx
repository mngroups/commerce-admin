import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import type { AnalyticsRange } from "@/features/analytics/schema";
import { ShopProvider } from "@/features/shop/shop-context";

const getAdsReportAction = vi.fn();
vi.mock("../../actions/ads.actions", () => ({ getAdsReportAction }));

const { useAdsReport } = await import("../use-ads-report");

function setup(range: AnalyticsRange, enabled: boolean) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <ShopProvider shopId="s1" singleShop={false}>
      <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    </ShopProvider>
  );
  return { qc, ...renderHook(() => useAdsReport(range, enabled), { wrapper }) };
}

describe("useAdsReport", () => {
  it("caches each range under the shop's key", async () => {
    getAdsReportAction.mockResolvedValue({ range: 7 });
    const { qc, result } = setup(7, true);
    await waitFor(() => expect(result.current.data).toEqual({ range: 7 }));
    expect(getAdsReportAction).toHaveBeenCalledWith(7);
    expect(qc.getQueryData(["shop", "s1", "ads-report", 7])).toEqual({ range: 7 });
  });

  it("does not call the API when disabled", () => {
    getAdsReportAction.mockClear();
    setup(30, false);
    expect(getAdsReportAction).not.toHaveBeenCalled();
  });
});

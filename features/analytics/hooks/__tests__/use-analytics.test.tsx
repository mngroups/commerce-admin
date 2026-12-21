import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { ShopProvider } from "@/features/shop/shop-context";

import type { AnalyticsRange } from "../../schema";

const getAnalyticsAction = vi.fn();
vi.mock("../../actions/analytics.actions", () => ({ getAnalyticsAction }));

const { useAnalytics } = await import("../use-analytics");

function setup(range: AnalyticsRange, enabled: boolean) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <ShopProvider shopId="s1" singleShop={false}>
      <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    </ShopProvider>
  );
  return { qc, ...renderHook(() => useAnalytics(range, enabled), { wrapper }) };
}

describe("useAnalytics", () => {
  it("caches each range under the shop's key", async () => {
    getAnalyticsAction.mockResolvedValue({ range: 7 });
    const { qc, result } = setup(7, true);
    await waitFor(() => expect(result.current.data).toEqual({ range: 7 }));
    expect(getAnalyticsAction).toHaveBeenCalledWith(7);
    expect(qc.getQueryData(["shop", "s1", "analytics", 7])).toEqual({ range: 7 });
  });

  it("does not call the API when disabled", () => {
    getAnalyticsAction.mockClear();
    setup(30, false);
    expect(getAnalyticsAction).not.toHaveBeenCalled();
  });
});

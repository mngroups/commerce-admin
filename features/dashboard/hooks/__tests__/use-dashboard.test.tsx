import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { ShopProvider } from "@/features/shop/shop-context";

const getDashboardAction = vi.fn();
vi.mock("../../actions/dashboard.actions", () => ({ getDashboardAction }));

const { useDashboard } = await import("../use-dashboard");

function setup(enabled: boolean) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <ShopProvider shopId="s1" singleShop={false}>
      <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    </ShopProvider>
  );
  return { qc, ...renderHook(() => useDashboard(enabled), { wrapper }) };
}

describe("useDashboard", () => {
  it("caches under the shop's key", async () => {
    getDashboardAction.mockResolvedValue({ orders_today: 3 });
    const { qc, result } = setup(true);
    await waitFor(() => expect(result.current.data).toEqual({ orders_today: 3 }));
    expect(qc.getQueryData(["shop", "s1", "dashboard"])).toEqual({ orders_today: 3 });
  });

  it("does not call the API when disabled", () => {
    getDashboardAction.mockClear();
    setup(false);
    expect(getDashboardAction).not.toHaveBeenCalled();
  });
});

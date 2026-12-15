import { act, renderHook, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { fail, shopQueryWrapper } from "@/test-utils/query";

const actions = {
  listPlatformShopsAction: vi.fn(),
  createPlatformShopAction: vi.fn(),
  getPlatformShopAction: vi.fn(),
  listPlansAction: vi.fn(),
  getSubscriptionAction: vi.fn(),
  startSubscriptionAction: vi.fn(),
  changeSubscriptionAction: vi.fn(),
  getPlatformLocationAction: vi.fn(),
  setPlatformLocationAction: vi.fn(),
};
vi.mock("../../actions/platform-shops.actions", () => actions);

const hooks = await import("../use-platform-shop");

it("re-reads a cached subscription on open and after a refusal", async () => {
  actions.getSubscriptionAction.mockResolvedValue({ status: "past_due" });
  const { qc, wrapper } = shopQueryWrapper();
  qc.setDefaultOptions({ queries: { staleTime: 300_000, retry: false } });
  qc.setQueryData(hooks.platformShopKey("s1", "shop-1", "subscription"), { status: "trial" });
  const sub = renderHook(() => hooks.useSubscription("shop-1"), { wrapper });
  await waitFor(() => expect(sub.result.current.data?.status).toBe("past_due"));

  actions.changeSubscriptionAction.mockResolvedValue(fail("Perubahan status tidak diizinkan"));
  actions.getSubscriptionAction.mockResolvedValue({ status: "cancelled" });
  const change = renderHook(() => hooks.useChangeSubscription("shop-1"), { wrapper });
  await act(async () => {
    await change.result.current.mutateAsync({ status: "active" }).catch(() => undefined);
  });
  await waitFor(() => expect(sub.result.current.data?.status).toBe("cancelled"));
});

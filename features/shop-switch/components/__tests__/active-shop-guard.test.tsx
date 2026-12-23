import { QueryClientProvider, useMutation } from "@tanstack/react-query";
import { act, render, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ShopProvider } from "@/features/shop/shop-context";
import { createQueryClient } from "@/lib/query/client";
import { SKIP_MUTATION_GUARD } from "@/lib/query/mutation-guard";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
const activeShopCookie = vi.fn();
vi.mock("../../actions/shop-switch.actions", () => ({
  getActiveShopCookie: () => activeShopCookie(),
}));
const toast = { error: vi.fn() };
vi.mock("@/lib/toast", () => ({ toast }));

const { ActiveShopGuard, SHOP_CHANGED_MESSAGE } = await import("../active-shop-guard");

/** The tab shows shop "s-x"; the guard is mounted the way the protected layout mounts it. */
function setup() {
  const qc = createQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>
      <ShopProvider shopId="s-x" singleShop={false}>
        <ActiveShopGuard />
        {children}
      </ShopProvider>
    </QueryClientProvider>
  );
  return { qc, wrapper };
}

describe("ActiveShopGuard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    activeShopCookie.mockResolvedValue("s-x");
  });

  it("refuses a mutation after another tab picked another shop, and reloads", async () => {
    activeShopCookie.mockResolvedValue("s-y");
    const mutationFn = vi.fn();
    const { result } = renderHook(() => useMutation({ mutationFn }), { wrapper: setup().wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync(undefined)).rejects.toThrow(SHOP_CHANGED_MESSAGE);
    });
    expect(mutationFn).not.toHaveBeenCalled();
    expect(refresh).toHaveBeenCalledTimes(1);
    // No onError of its own: the guard's toast is the only one.
    expect(toast.error).toHaveBeenCalledWith(SHOP_CHANGED_MESSAGE, { id: "active-shop-changed" });
  });

  it("leaves the toast to a mutation's own onError", async () => {
    activeShopCookie.mockResolvedValue("s-y");
    const mutationFn = vi.fn();
    const onError = vi.fn();
    const { result } = renderHook(() => useMutation({ mutationFn, onError }), {
      wrapper: setup().wrapper,
    });
    act(() => result.current.mutate(undefined));
    await waitFor(() => expect(onError).toHaveBeenCalled());
    expect(onError.mock.calls[0]?.[0]).toHaveProperty("message", SHOP_CHANGED_MESSAGE);
    expect(mutationFn).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("lets a mutation through while the cookie still names this tab's shop, or none", async () => {
    const mutationFn = vi.fn().mockResolvedValue("done");
    const { result } = renderHook(() => useMutation({ mutationFn }), { wrapper: setup().wrapper });
    await act(async () => {
      expect(await result.current.mutateAsync(undefined)).toBe("done");
    });
    activeShopCookie.mockResolvedValue(null);
    await act(async () => {
      expect(await result.current.mutateAsync(undefined)).toBe("done");
    });
    expect(mutationFn).toHaveBeenCalledTimes(2);
    expect(refresh).not.toHaveBeenCalled();
  });

  it("never stops a mutation marked to skip it (switching shop or org)", async () => {
    activeShopCookie.mockResolvedValue("s-y");
    const mutationFn = vi.fn().mockResolvedValue(null);
    const { result } = renderHook(
      () => useMutation({ mutationFn, meta: { [SKIP_MUTATION_GUARD]: true } }),
      { wrapper: setup().wrapper }
    );
    await act(async () => {
      await result.current.mutateAsync(undefined);
    });
    expect(mutationFn).toHaveBeenCalled();
    expect(activeShopCookie).not.toHaveBeenCalled();
  });

  it("reloads when the tab comes back and the shop changed meanwhile", async () => {
    render(<span />, { wrapper: setup().wrapper });
    await act(async () => window.dispatchEvent(new Event("focus")));
    expect(refresh).not.toHaveBeenCalled();
    activeShopCookie.mockResolvedValue("s-y");
    await act(async () => document.dispatchEvent(new Event("visibilitychange")));
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(toast.error).toHaveBeenCalledWith(SHOP_CHANGED_MESSAGE, { id: "active-shop-changed" });
  });

  it("stops guarding once unmounted", async () => {
    activeShopCookie.mockResolvedValue("s-y");
    const { qc, wrapper } = setup();
    const view = render(<span />, { wrapper });
    view.unmount();
    const mutationFn = vi.fn().mockResolvedValue(1);
    const { result } = renderHook(() => useMutation({ mutationFn }), {
      wrapper: ({ children }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>,
    });
    await act(async () => {
      await result.current.mutateAsync(undefined);
    });
    expect(mutationFn).toHaveBeenCalled();
  });
});

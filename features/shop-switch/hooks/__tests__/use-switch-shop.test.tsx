import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ShopProvider } from "@/features/shop/shop-context";
import { createQueryClient } from "@/lib/query/client";
import { setMutationGuard } from "@/lib/query/mutation-guard";
import { shopQueryWrapper } from "@/test-utils/query";

let pathname = "/pesanan/o-1";
const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => pathname,
}));
const switchShop = vi.fn();
vi.mock("../../actions/shop-switch.actions", () => ({
  switchShop: (id: string) => switchShop(id),
}));

const { menuScreenOf, useSwitchShop } = await import("../use-switch-shop");

describe("menuScreenOf", () => {
  it("is the menu screen a path belongs to", () => {
    expect(menuScreenOf("/pesanan/o-1")).toBe("/pesanan");
    expect(menuScreenOf("/pengaturan/staf")).toBe("/pengaturan/staf");
    expect(menuScreenOf("/pengaturan/info-toko")).toBe("/pengaturan");
    expect(menuScreenOf("/platform/toko/s-1")).toBe("/platform/toko");
    expect(menuScreenOf("/")).toBe("/");
    expect(menuScreenOf("/pesanan-lama")).toBe("/");
  });
});

describe("useSwitchShop", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    switchShop.mockResolvedValue({ ok: true, data: null });
  });

  it("moves a detail page to its list after the switch", async () => {
    const { result } = renderHook(() => useSwitchShop(), { wrapper: shopQueryWrapper().wrapper });
    act(() => result.current.mutate("s-b"));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/pesanan"));
  });

  it("stays on a list: the re-rendered layout reloads it", async () => {
    pathname = "/pesanan";
    const { result } = renderHook(() => useSwitchShop(), { wrapper: shopQueryWrapper().wrapper });
    act(() => result.current.mutate("s-b"));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(push).not.toHaveBeenCalled();
  });

  it("switches even while the active-shop guard would refuse other mutations", async () => {
    const qc = createQueryClient();
    const check = vi.fn().mockRejectedValue(new Error("toko berubah"));
    setMutationGuard(qc.getMutationCache(), { check, unhandled: vi.fn() });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <ShopProvider shopId="s-a" singleShop={false}>
        <QueryClientProvider client={qc}>{children}</QueryClientProvider>
      </ShopProvider>
    );
    const { result } = renderHook(() => useSwitchShop(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync("s-b");
    });
    expect(switchShop).toHaveBeenCalledWith("s-b");
    expect(check).not.toHaveBeenCalled();
  });
});

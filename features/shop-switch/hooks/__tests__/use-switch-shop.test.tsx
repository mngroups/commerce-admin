import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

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
});

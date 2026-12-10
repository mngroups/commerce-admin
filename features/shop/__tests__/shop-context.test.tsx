import { render, renderHook, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { ShopProvider, shopKey, useShopId, useSingleShop } from "../shop-context";

const wrap =
  (shopId: string | null, singleShop = false) =>
  ({ children }: { children: ReactNode }) => (
    <ShopProvider shopId={shopId} singleShop={singleShop}>
      {children}
    </ShopProvider>
  );

describe("shop context", () => {
  it("builds keys that start with the shop id", () => {
    expect(shopKey("s1", "orders")).toEqual(["shop", "s1", "orders"]);
    expect(shopKey("s1", "orders", { page: 1 })).toEqual(["shop", "s1", "orders", { page: 1 }]);
  });

  it("returns the active shop id and mode", () => {
    expect(renderHook(() => useShopId(), { wrapper: wrap("s1") }).result.current).toBe("s1");
    expect(renderHook(() => useSingleShop(), { wrapper: wrap("s1", true) }).result.current).toBe(
      true
    );
  });

  it("throws outside a provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(() => useShopId())).toThrow("ShopProvider");
    expect(() => renderHook(() => useSingleShop())).toThrow("ShopProvider");
  });

  it("throws when there is no active org", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(() => useShopId(), { wrapper: wrap(null) })).toThrow(
      "Toko aktif tidak ditemukan"
    );
  });

  it("renders its children", () => {
    render(<p>isi</p>, { wrapper: wrap("s1") });
    expect(screen.getByText("isi")).toBeInTheDocument();
  });
});

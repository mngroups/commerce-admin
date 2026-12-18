import { PermissionsProvider } from "@mono/auth/react";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { ShopProvider } from "@/features/shop/shop-context";
import { ROUTE_PERMISSIONS } from "@/lib/permissions/routes";

import { useCanOpen } from "../use-can-open";

function canOpenWith(permissions: string[], singleShop = false) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <ShopProvider shopId="s1" singleShop={singleShop}>
      <PermissionsProvider permissions={permissions} routes={ROUTE_PERMISSIONS}>
        {children}
      </PermissionsProvider>
    </ShopProvider>
  );
  return renderHook(() => useCanOpen(), { wrapper }).result.current;
}

describe("useCanOpen", () => {
  it("follows the route permissions", () => {
    const canOpen = canOpenWith(["shop.order:view"]);
    expect(canOpen("/pesanan")).toBe(true);
    expect(canOpen("/produk")).toBe(false);
    expect(canOpen("/dashboard")).toBe(true);
  });

  it("hides SaaS-only screens in a single-shop deployment", () => {
    expect(canOpenWith(["platform.shop:manage"])("/platform/toko")).toBe(true);
    expect(canOpenWith(["platform.shop:manage"], true)("/platform/toko")).toBe(false);
    const single = canOpenWith(["shop.settings:manage"], true);
    expect(single("/tampilan-toko")).toBe(false);
    expect(single("/pengaturan")).toBe(true);
  });
});

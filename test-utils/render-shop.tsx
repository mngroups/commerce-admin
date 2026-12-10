import { PermissionsProvider } from "@mono/auth/react";
import { Toaster } from "@mono/ui";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";

import { ShopProvider } from "@/features/shop/shop-context";
import { ROUTE_PERMISSIONS } from "@/lib/permissions/routes";

/** Every shop permission, for screens tested as the owner. */
export const OWNER = [
  "shop.product:manage",
  "shop.order:view",
  "shop.order:manage",
  "shop.customer:view",
  "shop.customer:export",
  "shop.settings:manage",
  "shop.voucher:manage",
  "platform.shop:manage",
];

/** Renders a screen inside shop "s1" with the given permissions and a fresh QueryClient. */
export function renderShop(
  ui: ReactElement,
  { permissions = OWNER, singleShop = false }: { permissions?: string[]; singleShop?: boolean } = {}
) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <ShopProvider shopId="s1" singleShop={singleShop}>
      <PermissionsProvider permissions={permissions} routes={ROUTE_PERMISSIONS}>
        <QueryClientProvider client={qc}>
          {children}
          <Toaster position="top-right" />
        </QueryClientProvider>
      </PermissionsProvider>
    </ShopProvider>
  );
  return { qc, ...render(ui, { wrapper }) };
}

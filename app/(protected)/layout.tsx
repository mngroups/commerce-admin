import { PermissionsProvider } from "@mono/auth/react";
import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import type { ReactNode } from "react";
import { ThemeSync } from "@/components/theme-sync";
import { AppShell } from "@/features/app-shell/components/app-shell";
import { RestrictedPage } from "@/features/app-shell/components/restricted-page";
import ProtectedPage from "@/features/auth/components/protected-page";
import { ShopProvider } from "@/features/shop/shop-context";
import { getActiveShop } from "@/features/shop-switch/active-shop";
import { ActiveShopSync } from "@/features/shop-switch/components/active-shop-sync";
import { ChooseShopPage } from "@/features/shop-switch/components/choose-shop-page";
import { NoShopPage } from "@/features/shop-switch/components/no-shop-page";
import type { ActiveShop } from "@/features/shop-switch/schema";
import { COOKIES } from "@/lib/app-config";
import { getSupportConfig, isSingleShop } from "@/lib/env";
import { getPageTheme } from "@/lib/org-theme";
import { ROUTE_PERMISSIONS } from "@/lib/permissions/routes";
import {
  canAccessRoute,
  getActiveOrg,
  getPermissions,
  resolveLandingRoute,
} from "@/lib/permissions/server";
import { getPanelLogoUrl } from "@/lib/shop-logo";

// Everything behind the session is internal.
export const metadata: Metadata = { robots: { index: false, follow: false } };

/** The mobile browser bar follows the organization's color, when it has one. */
export async function generateViewport(): Promise<Viewport> {
  const { heroColor } = await getPageTheme();
  return heroColor ? { themeColor: heroColor } : {};
}

/** A jual-putus deployment, or a user without an org, has no shop list: as before, no switch. */
const NO_SHOP_LIST: ActiveShop = { shop: null, shops: [], orgWide: false };

/**
 * Mounts the shell and the route gate once for every protected page; pages
 * stay thin. Permissions are resolved here and passed down as a prop (not a
 * client query) so SSR and hydration agree. On the SaaS panel the page also needs a shop: none
 * → "Belum ada toko", several and none chosen → "Pilih toko".
 */
export default async function ProtectedLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get(COOKIES.sidebarState)?.value !== "false";
  const userName = cookieStore.get(COOKIES.username)?.value || "Pengguna";
  // Set by proxy.ts: layouts can't read the pathname otherwise.
  const pathname = (await headers()).get("x-pathname") ?? "";
  const allowed = !pathname || (await canAccessRoute(pathname));
  const permissions = await getPermissions();
  const hasAnyMenu = (await resolveLandingRoute()) !== null;
  const { org, orgCount } = await getActiveOrg();
  const singleShop = isSingleShop();
  const shopList = singleShop || !org ? null : await getActiveShop();
  const { shop, shops } = shopList ?? NO_SHOP_LIST;
  const [{ dark, tokens }, logoUrl] = await Promise.all([
    getPageTheme(),
    getPanelLogoUrl(org, shop),
  ]);

  const page = allowed ? children : <RestrictedPage variant={hasAnyMenu ? "route" : "account"} />;
  let content: ReactNode = page;
  let shopId: string | null = shop?.id ?? null;
  if (singleShop || !shopList) shopId = org?.id ?? null;
  else if (shops.length === 0) content = <NoShopPage />;
  else if (!shop) content = <ChooseShopPage shops={shops} />;
  else {
    const saved = cookieStore.get(COOKIES.activeShop)?.value;
    // A saved shop that is no longer theirs: the only one replaces it before any page loads.
    if (saved && saved !== shop.id) {
      content = <ActiveShopSync shopId={shop.id} />;
      shopId = null;
    }
  }

  return (
    <ShopProvider shopId={shopId} singleShop={singleShop}>
      <PermissionsProvider permissions={permissions} routes={ROUTE_PERMISSIONS}>
        <ThemeSync dark={dark} tokens={tokens} />
        <AppShell
          defaultOpen={defaultOpen}
          userName={userName}
          org={org}
          orgCount={orgCount}
          companyLogoUrl={logoUrl}
          support={getSupportConfig()}
          shop={shopId ? shop : null}
          shops={shops}
        >
          <ProtectedPage>{content}</ProtectedPage>
        </AppShell>
      </PermissionsProvider>
    </ShopProvider>
  );
}

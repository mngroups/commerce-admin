import { isRedirectError } from "@mono/auth";
import { PermissionsProvider } from "@mono/auth/react";
import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import type { ReactNode } from "react";
import { ThemeSync } from "@/components/theme-sync";
import { AppShell } from "@/features/app-shell/components/app-shell";
import { RestrictedPage } from "@/features/app-shell/components/restricted-page";
import {
  PLATFORM_BILLING_HREF,
  PLATFORM_HREF,
  PLATFORM_SHOPS_HREF,
  PLATFORM_THEMES_HREF,
} from "@/features/app-shell/constants/menu-items";
import ProtectedPage from "@/features/auth/components/protected-page";
import { ShopProvider } from "@/features/shop/shop-context";
import { getActiveShop } from "@/features/shop-switch/active-shop";
import { ActiveShopGuard } from "@/features/shop-switch/components/active-shop-guard";
import { ActiveShopSync } from "@/features/shop-switch/components/active-shop-sync";
import { ChooseShopPage } from "@/features/shop-switch/components/choose-shop-page";
import { NoShopPage } from "@/features/shop-switch/components/no-shop-page";
import { ShopListError } from "@/features/shop-switch/components/shop-list-error";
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

/** MN operator screens: about every shop, so they need no active shop and skip its gate. */
const OPERATOR_SCREENS = [
  { href: PLATFORM_HREF, label: "Dashboard Platform" },
  { href: PLATFORM_SHOPS_HREF, label: "Daftar toko" },
  { href: PLATFORM_BILLING_HREF, label: "Tagihan toko" },
  { href: PLATFORM_THEMES_HREF, label: "Tema toko" },
];

function isOperatorRoute(pathname: string): boolean {
  return pathname === "/platform" || pathname.startsWith("/platform/");
}

/** The member's shops; null when the list could not be loaded (the page offers a retry). */
async function loadShops(): Promise<ActiveShop | null> {
  try {
    return await getActiveShop();
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return null;
  }
}

/** The first operator screen the member may open, for the "no shop" page. */
async function firstOperatorScreen(): Promise<{ href: string; label: string } | null> {
  for (const screen of OPERATOR_SCREENS) {
    if (await canAccessRoute(screen.href)) return screen;
  }
  return null;
}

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
  const operatorRoute = isOperatorRoute(pathname);
  const hasShopList = !singleShop && org !== null;
  const loaded = hasShopList ? await loadShops() : NO_SHOP_LIST;
  const { shop: resolved, shops } = loaded ?? NO_SHOP_LIST;
  const saved = cookieStore.get(COOKIES.activeShop)?.value;
  // A saved shop that is no longer theirs: the only one replaces it before any seller page loads.
  const stale = resolved !== null && saved !== undefined && saved !== resolved.id;
  const shop = stale ? null : resolved;
  const [{ dark, tokens }, logoUrl] = await Promise.all([
    getPageTheme(),
    getPanelLogoUrl(org, shop),
  ]);

  let content: ReactNode = allowed ? (
    children
  ) : (
    <RestrictedPage variant={hasAnyMenu ? "route" : "account"} />
  );
  // Shop data is keyed by the active shop; operator data (and jual putus) by the org.
  let shopId: string | null = shop?.id ?? null;
  if (!hasShopList || operatorRoute) shopId = org?.id ?? null;
  else if (!loaded) content = <ShopListError />;
  else if (shops.length === 0) content = <NoShopPage operator={await firstOperatorScreen()} />;
  else if (stale && resolved) content = <ActiveShopSync shopId={resolved.id} />;
  else if (!shop) content = <ChooseShopPage shops={shops} />;
  // Seller calls carry the cookie's shop: refuse a write from a tab another tab switched away from.
  const guarded = hasShopList && !operatorRoute && shop !== null;

  return (
    <ShopProvider shopId={shopId} singleShop={singleShop}>
      <PermissionsProvider permissions={permissions} routes={ROUTE_PERMISSIONS}>
        <ThemeSync dark={dark} tokens={tokens} />
        {guarded && <ActiveShopGuard />}
        <AppShell
          defaultOpen={defaultOpen}
          userName={userName}
          org={org}
          orgCount={orgCount}
          companyLogoUrl={logoUrl}
          support={getSupportConfig()}
          shop={shop}
          shops={shops}
        >
          <ProtectedPage>{content}</ProtectedPage>
        </AppShell>
      </PermissionsProvider>
    </ShopProvider>
  );
}

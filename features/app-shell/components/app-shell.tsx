"use client";

import { filterAppShellMenu, AppShell as MonoAppShell } from "@mono/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useAuth } from "@/features/auth/hooks/use-auth";
import type { Org } from "@/features/auth/schema";
import { appVersion } from "@/features/brand/app-version";
import { AppLogo } from "@/features/brand/components/app-logo";
import { MonexaEgg } from "@/features/brand/components/brand";
import { EndedBanner } from "@/features/shop/components/ended-banner";
import { FrozenBanner } from "@/features/shop/components/frozen-banner";
import { useActiveShopId, useSingleShop } from "@/features/shop/shop-context";
import { ShopSwitcher } from "@/features/shop-switch/components/shop-switcher";
import type { MyShop } from "@/features/shop-switch/schema";
import { SupportButton } from "@/features/support/components/support-button";
import type { SupportConfig } from "@/features/support/message";
import { SupportProvider } from "@/features/support/support-context";
import { COOKIES } from "@/lib/app-config";

import {
  BOTTOM_NAV_ITEMS,
  MENU_ITEMS,
  OPERATOR_BOTTOM_NAV_ITEMS,
  OPERATOR_MENU_ITEMS,
} from "../constants/menu-items";
import { useCanOpen } from "../hooks/use-can-open";
import { useOperatorOnly } from "../hooks/use-operator-only";
import { OrgSwitcher } from "./org-switcher";

export function AppShell({
  children,
  defaultOpen,
  userName,
  org = null,
  orgCount = 0,
  companyLogoUrl = null,
  support = null,
  shop = null,
  shops = [],
}: {
  children: ReactNode;
  defaultOpen: boolean;
  userName: string;
  /** The token's active org; null shows the app name. */
  org?: Org | null;
  orgCount?: number;
  /** The shop's or client company's own logo; null (or a failed load) shows the Omza logo. */
  companyLogoUrl?: string | null;
  /** Where "Bantuan" sends reports; null renders no button and no top bar. */
  support?: SupportConfig | null;
  /** The shop being managed; null on a jual-putus deployment or while none is chosen. */
  shop?: MyShop | null;
  /** Every shop the member may manage; more than one shows the shop switcher. */
  shops?: MyShop[];
}) {
  const pathname = usePathname();
  const { logout } = useAuth();
  const canOpen = useCanOpen();
  const operatorOnly = useOperatorOnly();
  const menu = filterAppShellMenu(operatorOnly ? OPERATOR_MENU_ITEMS : MENU_ITEMS, canOpen);
  const tabs = operatorOnly ? OPERATOR_BOTTOM_NAV_ITEMS : BOTTOM_NAV_ITEMS;
  const bottomNav = tabs.filter((item) => canOpen(item.href));
  const activeShopId = useActiveShopId();
  const singleShop = useSingleShop();
  const switcher =
    shop && shops.length > 1 ? <ShopSwitcher shops={shops} activeId={shop.id} /> : null;

  return (
    <SupportProvider config={support}>
      <MonoAppShell
        menu={menu}
        bottomNav={bottomNav}
        pathname={pathname}
        linkComponent={Link}
        brand={
          <OrgSwitcher
            org={org}
            orgCount={orgCount}
            logo={
              <AppLogo
                companyLogoUrl={companyLogoUrl}
                className="h-11 w-auto max-w-44 object-contain object-left"
              />
            }
          />
        }
        user={{ name: userName }}
        headerActions={
          switcher || support ? (
            <>
              {switcher}
              {support && (
                <SupportButton
                  config={support}
                  shopName={shop?.name ?? org?.name ?? null}
                  shopId={shop?.id ?? org?.id ?? null}
                  reporter={userName}
                />
              )}
            </>
          ) : undefined
        }
        onLogout={logout}
        appVersion={appVersion()}
        defaultOpen={defaultOpen}
        onOpenChange={(open) => {
          document.cookie = `${COOKIES.sidebarState}=${open}; path=/; max-age=31536000; samesite=lax`;
        }}
      >
        <div className="mx-auto w-full max-w-7xl px-4 py-4 pb-[calc(1rem+var(--safe-bottom))] md:px-8 md:py-8 xl:px-12">
          {/* Shop data is keyed by the active shop: not while "Pilih toko" is up, nor on the
              operator screens, which are keyed by the org. */}
          {activeShopId && (singleShop || shop?.id === activeShopId) && (
            <>
              <EndedBanner />
              <FrozenBanner />
            </>
          )}
          {children}
        </div>
        <MonexaEgg />
      </MonoAppShell>
    </SupportProvider>
  );
}

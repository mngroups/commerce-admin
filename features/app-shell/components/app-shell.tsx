"use client";

import { usePermissions } from "@mono/auth/react";
import { filterAppShellMenu, AppShell as MonoAppShell } from "@mono/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useAuth } from "@/features/auth/hooks/use-auth";
import type { Org } from "@/features/auth/schema";
import { appVersion } from "@/features/brand/app-version";
import { AppLogo } from "@/features/brand/components/app-logo";
import { MonexaEgg } from "@/features/brand/components/brand";
import { useSingleShop } from "@/features/shop/shop-context";
import { COOKIES } from "@/lib/app-config";

import {
  BOTTOM_NAV_ITEMS,
  MENU_ITEMS,
  PLATFORM_SHOPS_HREF,
  STOREFRONT_HREF,
} from "../constants/menu-items";
import { OrgSwitcher } from "./org-switcher";

export function AppShell({
  children,
  defaultOpen,
  userName,
  org = null,
  orgCount = 0,
  companyLogoUrl = null,
}: {
  children: ReactNode;
  defaultOpen: boolean;
  userName: string;
  /** The token's active org; null shows the app name. */
  org?: Org | null;
  orgCount?: number;
  /** The client company's logo; null (or a failed load) shows the Omza logo. */
  companyLogoUrl?: string | null;
}) {
  const pathname = usePathname();
  const { canAccessRoute } = usePermissions();
  const { logout } = useAuth();
  const singleShop = useSingleShop();
  const canOpen = (href: string) =>
    !(singleShop && (href === PLATFORM_SHOPS_HREF || href === STOREFRONT_HREF)) &&
    canAccessRoute(href);
  const menu = filterAppShellMenu(MENU_ITEMS, canOpen);
  const bottomNav = BOTTOM_NAV_ITEMS.filter((item) => canOpen(item.href));

  return (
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
      onLogout={logout}
      appVersion={appVersion()}
      defaultOpen={defaultOpen}
      onOpenChange={(open) => {
        document.cookie = `${COOKIES.sidebarState}=${open}; path=/; max-age=31536000; samesite=lax`;
      }}
    >
      <div className="mx-auto w-full max-w-7xl px-4 py-4 pb-[calc(1rem+var(--safe-bottom))] md:px-8 md:py-8 xl:px-12">
        {children}
      </div>
      <MonexaEgg />
    </MonoAppShell>
  );
}

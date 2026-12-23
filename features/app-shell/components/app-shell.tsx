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
import { FrozenBanner } from "@/features/shop/components/frozen-banner";
import { SupportButton } from "@/features/support/components/support-button";
import type { SupportConfig } from "@/features/support/message";
import { SupportProvider } from "@/features/support/support-context";
import { COOKIES } from "@/lib/app-config";

import { BOTTOM_NAV_ITEMS, MENU_ITEMS } from "../constants/menu-items";
import { useCanOpen } from "../hooks/use-can-open";
import { OrgSwitcher } from "./org-switcher";

export function AppShell({
  children,
  defaultOpen,
  userName,
  org = null,
  orgCount = 0,
  companyLogoUrl = null,
  support = null,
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
}) {
  const pathname = usePathname();
  const { logout } = useAuth();
  const canOpen = useCanOpen();
  const menu = filterAppShellMenu(MENU_ITEMS, canOpen);
  const bottomNav = BOTTOM_NAV_ITEMS.filter((item) => canOpen(item.href));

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
          support ? (
            <SupportButton
              config={support}
              shopName={org?.name ?? null}
              shopId={org?.id ?? null}
              reporter={userName}
            />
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
          <FrozenBanner />
          {children}
        </div>
        <MonexaEgg />
      </MonoAppShell>
    </SupportProvider>
  );
}

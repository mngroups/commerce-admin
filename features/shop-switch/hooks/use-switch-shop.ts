"use client";

import { unwrapServerAction } from "@mono/auth";
import { isAppShellGroup } from "@mono/ui";
import { getErrorMessage } from "@mono/utils";
import { useMutation } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";

import { MENU_ITEMS } from "@/features/app-shell/constants/menu-items";
import { SKIP_MUTATION_GUARD } from "@/lib/query/mutation-guard";
import { toast } from "@/lib/toast";

import { switchShop } from "../actions/shop-switch.actions";

const MENU_HREFS = MENU_ITEMS.flatMap((entry) =>
  isAppShellGroup(entry) ? entry.children.map((child) => child.href) : [entry.href]
);

/**
 * The menu screen a path belongs to: a record of the previous shop (`/pesanan/<id>`) has no
 * meaning in the next one, so a switch lands on its list (`/pesanan`). "/" when none matches.
 */
export function menuScreenOf(pathname: string): string {
  const matches = MENU_HREFS.filter((href) => pathname === href || pathname.startsWith(`${href}/`));
  return matches.sort((a, b) => b.length - a.length)[0] ?? "/";
}

/**
 * Switches the active shop. The action re-renders the layout under the new shop id (so every
 * `shopKey` query refetches); a detail page also moves to its list.
 */
export function useSwitchShop() {
  const router = useRouter();
  const pathname = usePathname();
  return useMutation({
    // Pass only the id: React Query would add a non-serializable context argument.
    mutationFn: async (shopId: string) => unwrapServerAction(await switchShop(shopId)),
    // Picking a shop is how a tab catches up with another tab's choice: never refused for it.
    meta: { [SKIP_MUTATION_GUARD]: true },
    onSuccess: () => {
      const screen = menuScreenOf(pathname);
      if (screen !== pathname) router.push(screen);
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

import "server-only";

import { isRedirectError } from "@mono/auth";
import { createPermissionGate } from "@mono/auth/server";
import { cache } from "react";

import {
  MENU_ITEMS,
  PLATFORM_HREF,
  SAAS_ONLY_HREFS,
} from "@/features/app-shell/constants/menu-items";
import { getAuthCheckAction } from "@/features/auth/actions/auth-check.actions";
import type { Org } from "@/features/auth/schema";
import { isSingleShop } from "@/lib/env";
import { authFlow, hasSession } from "@/lib/session";

import { ROUTE_PERMISSIONS } from "./routes";

// One GET /v1/auth/check per request, shared by the gate and the org brand.
const getAuthCheck = cache(getAuthCheckAction);

// Server RBAC gate: permissions from GET /v1/auth/check, cached per request,
// failing open when the check is unreachable (the BE still authorizes).
// Menu order is the landing order; a group contributes its pages in order.
const LANDING_ROUTES = MENU_ITEMS.flatMap((entry) =>
  "children" in entry ? entry.children.map((child) => child.href) : [entry.href]
);

export const { getPermissions, can, canAccessRoute } = createPermissionGate({
  routes: ROUTE_PERMISSIONS,
  landingRoutes: LANDING_ROUTES,
  hasSession,
  fetchPermissions: async () => (await getAuthCheck()).permissions,
});

/**
 * The first menu page the user may open, or null. Unlike the kit's, it skips screens a
 * single-shop deployment does not have, and the operator screens (first in the menu) while
 * permissions are unknown: the gate fails open, which would land every seller there.
 */
export async function resolveLandingRoute(): Promise<string | null> {
  const unknown = (await getPermissions()) === null;
  const singleShop = isSingleShop();
  for (const href of LANDING_ROUTES) {
    if (singleShop && SAAS_ONLY_HREFS.includes(href)) continue;
    if (unknown && (href === PLATFORM_HREF || href.startsWith(`${PLATFORM_HREF}/`))) continue;
    if (await canAccessRoute(href)) return href;
  }
  return null;
}

export type ActiveOrg = { org: Org | null; orgCount: number };

/** Runs `load`; any failure except a session-expiry redirect yields `fallback`. */
async function orFallback<T>(load: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await load();
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return fallback;
  }
}

/**
 * The token's active org and how many orgs the user has, for the shell's brand.
 * The org list is only fetched when there is an org, so single-org users never
 * pay for it twice. Fails soft: the brand falls back to the app name.
 */
export const getActiveOrg = cache(async (): Promise<ActiveOrg> => {
  const none: ActiveOrg = { org: null, orgCount: 0 };
  if (!(await hasSession())) return none;
  const org = await orFallback(async () => (await getAuthCheck()).org ?? null, null);
  if (!org) return none;
  const orgCount = await orFallback(async () => (await authFlow.listOrgs()).length, 1);
  return { org, orgCount };
});

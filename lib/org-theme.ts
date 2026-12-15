import "server-only";

import { type BrandTokens, brandTokens } from "@mono/ui/brand";
import { headers } from "next/headers";
import { cache } from "react";
import { z } from "zod";

import { getAuthPortalUrl } from "./app-config";
import { getActiveOrg } from "./permissions/server";

/** What `<html>` needs: the `dark` class and the CSS variables that differ from the default. */
export type PageTheme = { dark: boolean; heroColor: string | null; tokens: Partial<BrandTokens> };

const DEFAULT_THEME: PageTheme = { dark: false, heroColor: null, tokens: {} };
const TIMEOUT_MS = 2_000;
const FRESH_MS = 30_000;

/**
 * Themes by organization, shared by all users of this server: they are public. Not Next's fetch
 * cache, which answers the first visit after a change with the old theme. A failure is kept for
 * the same 30 seconds, so pages don't each wait for the timeout while auth hangs.
 */
const themes = new Map<string, { theme: PageTheme; freshUntil: number }>();

/** Pages that belong to no organization, even when a signed-in user opens them. */
const UNTHEMED = ["/login", "/logout"];

const orgThemeSchema = z.object({
  mode: z.enum(["light", "dark"]),
  // Goes into a style attribute: nothing but a plain hex colour gets through.
  heroColor: z
    .string()
    .regex(/^#[0-9a-f]{6}$/)
    .nullable(),
});

async function fetchTheme(orgId: string): Promise<PageTheme> {
  const res = await fetch(
    `${getAuthPortalUrl()}/branding/org-themes/${encodeURIComponent(orgId)}`,
    { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) }
  );
  if (res.status === 404) return DEFAULT_THEME;
  if (!res.ok) throw new Error(`Theme request failed: ${res.status}`);
  const { mode, heroColor } = orgThemeSchema.parse(await res.json());
  return {
    dark: mode === "dark",
    heroColor,
    tokens: heroColor ? brandTokens(heroColor, mode) : {},
  };
}

async function themeOf(orgId: string): Promise<PageTheme> {
  const known = themes.get(orgId);
  if (known && Date.now() < known.freshUntil) return known.theme;
  // While auth is down, the last look beats a sudden switch to the default.
  const theme = await fetchTheme(orgId).catch(() => known?.theme ?? DEFAULT_THEME);
  themes.set(orgId, { theme, freshUntil: Date.now() + FRESH_MS });
  return theme;
}

/**
 * The active organization's look, set in auth admin. A theme is decoration, so every failure
 * gives the default. That includes a session-expiry redirect from the shared auth check: the
 * protected layout awaits the same cached check and performs it.
 */
export const getPageTheme = cache(async (): Promise<PageTheme> => {
  // Set by proxy.ts; absent on /health and /version, which must not call anything.
  const pathname = (await headers()).get("x-pathname");
  if (!pathname || UNTHEMED.some((prefix) => pathname.startsWith(prefix))) return DEFAULT_THEME;
  if (!getAuthPortalUrl()) return DEFAULT_THEME;
  try {
    const { org } = await getActiveOrg();
    return org ? await themeOf(org.id) : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
});

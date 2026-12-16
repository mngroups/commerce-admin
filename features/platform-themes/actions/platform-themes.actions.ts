"use server";

import { ApiError, wrapServerAction } from "@mono/auth";

import { platformShopListSchema } from "@/features/platform-shops/schema";
import { previewTokenSchema } from "@/features/storefront/schema";
import { apiData } from "@/lib/api";
import { storeUrls } from "@/lib/env";

import {
  type PlatformTheme,
  type PlatformThemeDetail,
  type PreviewSource,
  platformThemeDetailSchema,
  platformThemeListSchema,
  type SaveThemeBody,
  savedThemeSchema,
  type ThemeShop,
  themeCheckSchema,
} from "../schema";

const THEMES = "/v1/platform/themes";
const themePath = (id: string) => `${THEMES}/${encodeURIComponent(id)}`;
const accessPath = (id: string, shopId: string) =>
  `${themePath(id)}/shops/${encodeURIComponent(shopId)}`;
const post = (body: unknown) => ({ method: "POST" as const, body: JSON.stringify(body) });

export async function listPlatformThemesAction(): Promise<PlatformTheme[]> {
  return (await apiData(THEMES, { method: "GET" }, platformThemeListSchema)).items;
}

/** One theme; null when there is none by that id (or it cannot be an id), so the page says so. */
export async function getPlatformThemeAction(id: string): Promise<PlatformThemeDetail | null> {
  try {
    return await apiData(themePath(id), { method: "GET" }, platformThemeDetailSchema);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 422)) return null;
    throw error;
  }
}

/** What saving this manifest would do. Stores nothing. */
export async function checkThemeAction(manifest: unknown) {
  return wrapServerAction(() => apiData(`${THEMES}/check`, post({ manifest }), themeCheckSchema));
}

export async function saveThemeAction(body: SaveThemeBody) {
  return wrapServerAction(() => apiData(THEMES, post(body), savedThemeSchema));
}

export async function themePreviewTokenAction(shopId: string, source: PreviewSource) {
  return wrapServerAction(() =>
    apiData(`${THEMES}/preview-token`, post({ shop_id: shopId, ...source }), previewTokenSchema)
  );
}

export async function grantThemeAction(id: string, shopId: string) {
  return wrapServerAction(() =>
    apiData(accessPath(id, shopId), { method: "PUT" }, platformThemeDetailSchema)
  );
}

export async function revokeThemeAction(id: string, shopId: string) {
  return wrapServerAction(() =>
    apiData(accessPath(id, shopId), { method: "DELETE" }, platformThemeDetailSchema)
  );
}

const PAGE_SIZE = 100;

/** Every shop, for the pickers. */
export async function listThemeShopsAction(): Promise<ThemeShop[]> {
  const shops: ThemeShop[] = [];
  for (let page = 1; ; page++) {
    const { items, total } = await apiData(
      "/v1/platform/shops",
      { method: "GET", params: { page, page_size: PAGE_SIZE } },
      platformShopListSchema
    );
    shops.push(
      ...items.map((s) => ({
        id: s.id,
        name: s.name,
        slug: s.slug,
        suspended: s.status === "suspended",
        preview_origin: storeUrls(s, false)?.preview_origin ?? null,
      }))
    );
    if (items.length === 0 || shops.length >= total) return shops;
  }
}

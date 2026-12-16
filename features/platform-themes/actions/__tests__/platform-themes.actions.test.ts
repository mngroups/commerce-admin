import { ApiError } from "@mono/auth";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CHECK, MANIFEST, THEME_DETAIL } from "@/test-utils/fixtures/platform-themes";
import { SETTINGS } from "@/test-utils/fixtures/shop";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));

const actions = await import("../platform-themes.actions");
const THEMES = "/v1/platform/themes";
const sent = () => apiData.mock.calls.map((c) => c.slice(0, 2));

describe("platform theme actions", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllEnvs());

  it("reads the list and one theme, null for an unknown one", async () => {
    apiData.mockResolvedValueOnce({ items: [] });
    expect(await actions.listPlatformThemesAction()).toEqual([]);
    apiData.mockResolvedValueOnce(THEME_DETAIL);
    expect(await actions.getPlatformThemeAction("toko-ani")).toEqual(THEME_DETAIL);
    expect(sent()).toEqual([
      [THEMES, { method: "GET" }],
      [`${THEMES}/toko-ani`, { method: "GET" }],
    ]);
    apiData.mockRejectedValueOnce(new ApiError("Tema tidak ditemukan", 404));
    expect(await actions.getPlatformThemeAction("x")).toBeNull();
    // An address typed by hand that cannot be a theme id.
    apiData.mockRejectedValueOnce(new ApiError("Tidak valid", 422));
    expect(await actions.getPlatformThemeAction("X Y")).toBeNull();
    apiData.mockRejectedValueOnce(new ApiError("Rusak", 500));
    await expect(actions.getPlatformThemeAction("x")).rejects.toThrow("Rusak");
  });

  it("checks, saves and previews", async () => {
    apiData.mockResolvedValue(CHECK);
    expect(await actions.checkThemeAction(MANIFEST)).toEqual({ ok: true, data: CHECK });
    await actions.saveThemeAction({ manifest: MANIFEST, base_version: 3 });
    await actions.themePreviewTokenAction("s1", { theme_id: "toko-ani" });
    expect(sent()).toEqual([
      [`${THEMES}/check`, { method: "POST", body: JSON.stringify({ manifest: MANIFEST }) }],
      [THEMES, { method: "POST", body: JSON.stringify({ manifest: MANIFEST, base_version: 3 }) }],
      [
        `${THEMES}/preview-token`,
        { method: "POST", body: JSON.stringify({ shop_id: "s1", theme_id: "toko-ani" }) },
      ],
    ]);
  });

  it("gives and takes access", async () => {
    apiData.mockResolvedValue(THEME_DETAIL);
    await actions.grantThemeAction("toko-ani", "s2");
    await actions.revokeThemeAction("toko-ani", "s2");
    expect(sent()).toEqual([
      [`${THEMES}/toko-ani/shops/s2`, { method: "PUT" }],
      [`${THEMES}/toko-ani/shops/s2`, { method: "DELETE" }],
    ]);
  });

  it("lists every shop, page by page, with where to preview it", async () => {
    vi.stubEnv("STOREFRONT_HOST_SUFFIX", ".omza.test");
    const page = Array.from({ length: 100 }, (_, i) => ({ ...SETTINGS, id: `a${i}` }));
    apiData
      .mockResolvedValueOnce({ items: page, total: 101 })
      .mockResolvedValueOnce({ items: [{ ...SETTINGS, status: "suspended" }], total: 101 });
    const shops = await actions.listThemeShopsAction();
    expect(shops).toHaveLength(101);
    expect(shops[100]).toEqual({
      id: "s1",
      name: "Toko Contoh",
      slug: "toko-contoh",
      suspended: true,
      preview_origin: "https://toko-contoh.omza.test",
    });
    expect(apiData.mock.calls.map((c) => c[1].params.page)).toEqual([1, 2]);
  });

  it("stops when a page comes back empty, and has no preview without a store host", async () => {
    vi.stubEnv("STOREFRONT_HOST_SUFFIX", "");
    apiData
      .mockResolvedValueOnce({ items: [SETTINGS], total: 5 })
      .mockResolvedValueOnce({ items: [], total: 5 });
    expect(await actions.listThemeShopsAction()).toMatchObject([{ preview_origin: null }]);
  });
});

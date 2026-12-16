import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { contractKeys } from "@/test-utils/contract";
import { SETTINGS } from "@/test-utils/fixtures/shop";
import { DRAFT as draft, HERO_KEY, LOGO_KEY, VIEW } from "@/test-utils/fixtures/storefront";
import { shopQueryWrapper } from "@/test-utils/query";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));

const { sellerViewSchema, previewTokenSchema } = await import("../schema");
const { getStorefrontAction, saveDraftAction, publishAction, previewTokenAction } = await import(
  "../actions/storefront.actions"
);
const { useStorefront, useSaveDraft } = await import("../hooks/use-storefront");

/** Answers the two GETs `getStorefrontAction` makes, by path. */
function answerReads(settings = SETTINGS) {
  apiData.mockImplementation(async (path: string) =>
    path === "/v1/storefront/config" ? VIEW : settings
  );
}

describe("storefront data", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("MEDIA_BASE_URL", "https://cdn.test/media");
    vi.stubEnv("STOREFRONT_HOST_SUFFIX", ".omza.mngroup.id");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("mirrors the API", () => {
    expect(Object.keys(sellerViewSchema.shape).sort()).toEqual(
      contractKeys("/v1/storefront/config", "get")
    );
    expect(Object.keys(previewTokenSchema.shape).sort()).toEqual(
      contractKeys("/v1/storefront/preview-token", "post")
    );
    expect(sellerViewSchema.parse(VIEW)).toEqual(VIEW);
  });

  it("loads the view with media URLs and the store addresses", async () => {
    answerReads({ ...SETTINGS, slug: "kopi", domain: "kopiku.id" });
    const data = await getStorefrontAction();
    expect(data.view).toEqual(VIEW);
    expect(data.media).toEqual({
      [LOGO_KEY]: `https://cdn.test/media/${LOGO_KEY}`,
      [HERO_KEY]: `https://cdn.test/media/${HERO_KEY}`,
    });
    expect(data.store).toEqual({
      preview_origin: "https://kopi.omza.mngroup.id",
      // VIEW's plan has no custom domain, so "Lihat toko" stays on the Omza address.
      public_url: "https://kopi.omza.mngroup.id",
    });
    expect(data.custom_domain).toBe("kopiku.id");
  });

  it("has the published look's media too, for going back to it", async () => {
    const other = "uploads/33333333-3333-4333-8333-333333333333/lama.png";
    const published = { ...draft, brand: { ...draft.brand, logo_key: other } };
    apiData.mockImplementation(async (path: string) =>
      path === "/v1/storefront/config" ? { ...VIEW, published } : SETTINGS
    );
    const { media } = await getStorefrontAction();
    expect(Object.keys(media).sort()).toEqual([HERO_KEY, LOGO_KEY, other].sort());
  });

  it("has no store addresses without the host suffix", async () => {
    vi.stubEnv("STOREFRONT_HOST_SUFFIX", "");
    answerReads();
    expect((await getStorefrontAction()).store).toBeNull();
  });

  it("saves the draft, publishes and asks for a preview token", async () => {
    apiData.mockResolvedValue(VIEW);
    expect(await saveDraftAction(draft)).toEqual({ ok: true, data: VIEW });
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual([
      "/v1/storefront/config",
      { method: "PUT", body: JSON.stringify(draft) },
    ]);
    await publishAction();
    expect(apiData.mock.calls[1].slice(0, 2)).toEqual([
      "/v1/storefront/config/publish",
      { method: "POST" },
    ]);
    apiData.mockResolvedValue({ token: "t1", expires_at: "2026-12-14T10:00:00Z" });
    expect(await previewTokenAction()).toEqual({
      ok: true,
      data: { token: "t1", expires_at: "2026-12-14T10:00:00Z" },
    });
  });

  it("keeps the API's message when publishing is refused", async () => {
    const { ApiError } = await import("@mono/auth");
    apiData.mockRejectedValue(new ApiError("Tema ini tidak termasuk paket Anda", 403, 403));
    const res = await publishAction();
    expect(res.ok).toBe(false);
    expect(JSON.stringify(res)).toContain("Tema ini tidak termasuk paket Anda");
  });

  it("caches under the shop and stores the saved draft", async () => {
    answerReads();
    const { qc, wrapper } = shopQueryWrapper();
    const { result } = renderHook(() => useStorefront(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const saved = { ...VIEW, draft: { ...draft, theme: { ...draft.theme, preset: "elegan" } } };
    apiData.mockResolvedValue(saved);
    const save = renderHook(() => useSaveDraft(), { wrapper });
    await act(() => save.result.current.mutateAsync(saved.draft as typeof draft));
    const cached = qc.getQueryData<{ view: typeof VIEW }>(["shop", "s1", "storefront"]);
    expect(cached?.view.draft.theme.preset).toBe("elegan");
  });
});

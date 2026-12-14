import { afterEach, describe, expect, it, vi } from "vitest";

import { isSingleShop, mediaUrl, storeUrls } from "../env";

describe("env", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("reads SINGLE_SHOP strictly", () => {
    vi.stubEnv("SINGLE_SHOP", "true");
    expect(isSingleShop()).toBe(true);
    vi.stubEnv("SINGLE_SHOP", "1");
    expect(isSingleShop()).toBe(false);
    vi.stubEnv("SINGLE_SHOP", "");
    expect(isSingleShop()).toBe(false);
  });

  it("joins media keys onto the public base", () => {
    vi.stubEnv("MEDIA_BASE_URL", "https://cdn.test/media/");
    expect(mediaUrl("uploads/abc/foto.png")).toBe("https://cdn.test/media/uploads/abc/foto.png");
  });

  it("builds the store addresses from the platform suffix", () => {
    vi.stubEnv("STOREFRONT_HOST_SUFFIX", ".omza.mngroup.id");
    expect(storeUrls({ slug: "kopi", domain: null }, true)).toEqual({
      preview_origin: "https://kopi.omza.mngroup.id",
      public_url: "https://kopi.omza.mngroup.id",
    });
    expect(storeUrls({ slug: "kopi", domain: "kopiku.id" }, true)).toEqual({
      preview_origin: "https://kopi.omza.mngroup.id",
      public_url: "https://kopiku.id",
    });
    // A plan without custom domains: the stored domain isn't served, so link the Omza address.
    expect(storeUrls({ slug: "kopi", domain: "kopiku.id" }, false)).toEqual({
      preview_origin: "https://kopi.omza.mngroup.id",
      public_url: "https://kopi.omza.mngroup.id",
    });
  });

  it.each(["", "omza.mngroup.id"])("has no store addresses for suffix %j", (suffix) => {
    vi.stubEnv("STOREFRONT_HOST_SUFFIX", suffix);
    expect(storeUrls({ slug: "kopi", domain: null }, true)).toBeNull();
  });

  it("falls back to a root-relative key without a base", () => {
    vi.stubEnv("MEDIA_BASE_URL", "");
    expect(mediaUrl("uploads/abc/foto.png")).toBe("/uploads/abc/foto.png");
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";

import { isSingleShop, mediaUrl } from "../env";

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

  it("falls back to a root-relative key without a base", () => {
    vi.stubEnv("MEDIA_BASE_URL", "");
    expect(mediaUrl("uploads/abc/foto.png")).toBe("/uploads/abc/foto.png");
  });
});

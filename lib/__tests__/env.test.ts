import { afterEach, describe, expect, it, vi } from "vitest";

import { getSupportConfig, isSingleShop, mediaUrl, storeUrls } from "../env";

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

  it("reads the support number and hours", () => {
    vi.stubEnv("SUPPORT_WHATSAPP", "+62 812-3456-7890");
    vi.stubEnv("SUPPORT_HOURS", " Senin–Jumat, 09.00–17.00 WIB ");
    expect(getSupportConfig()).toEqual({
      whatsapp: "6281234567890",
      hours: "Senin–Jumat, 09.00–17.00 WIB",
    });
    vi.stubEnv("SUPPORT_HOURS", "");
    expect(getSupportConfig()?.hours).toBeNull();
  });

  it("hides the button without a usable number", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubEnv("SUPPORT_WHATSAPP", "");
    expect(getSupportConfig()).toBeNull();
    expect(warn).not.toHaveBeenCalled();
    vi.stubEnv("SUPPORT_WHATSAPP", "0812345678");
    expect(getSupportConfig()).toBeNull();
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});

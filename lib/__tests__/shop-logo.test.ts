import { beforeEach, describe, expect, it, vi } from "vitest";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));
const isSingleShop = vi.fn();
vi.mock("@/lib/env", () => ({ isSingleShop }));

const { getPanelLogoUrl } = await import("../shop-logo");
const ORG = { id: "o/1", name: "Toko A" };
/** A shop that is its own org (one org, one shop), without a logo in Tampilan toko. */
const OWN = { id: "o/1", name: "Toko A", slug: "toko-a", logo_url: null };
/** One of several shops of a partner org, with its own logo. */
const CLIENT = { id: "s-2", name: "Klien", slug: "klien", logo_url: "https://cdn.test/klien.png" };

describe("getPanelLogoUrl", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("AUTH_PORTAL_URL", "https://auth.test/");
    vi.stubEnv("AUTH_ORG_HINT", "mn");
    isSingleShop.mockReturnValue(false);
    apiData.mockResolvedValue({ custom_logo: true });
  });

  it("is the active shop's own logo when its plan has one", async () => {
    expect(await getPanelLogoUrl(ORG, CLIENT)).toBe("https://cdn.test/klien.png");
    expect(apiData.mock.calls[0][0]).toBe("/v1/shop/brand");
  });

  it("falls back to the org's logo only for a shop that is its own org", async () => {
    expect(await getPanelLogoUrl(ORG, OWN)).toBe("https://auth.test/branding/org-logos/o%2F1");
    expect(await getPanelLogoUrl(ORG, { ...CLIENT, logo_url: null })).toBeNull();
  });

  it("is Omza's on any other plan, whatever the deployment's own logo", async () => {
    apiData.mockResolvedValue({ custom_logo: false });
    expect(await getPanelLogoUrl(ORG, OWN)).toBeNull();
  });

  it("is Omza's when the API does not answer, without a shop or without a portal", async () => {
    apiData.mockRejectedValueOnce(new Error("down"));
    expect(await getPanelLogoUrl(ORG, OWN)).toBeNull();
    expect(await getPanelLogoUrl(ORG, null)).toBeNull();
    vi.stubEnv("AUTH_PORTAL_URL", "");
    expect(await getPanelLogoUrl(ORG, OWN)).toBeNull();
  });

  it("lets a session-expiry redirect through", async () => {
    const redirect = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;replace;/logout;307;",
    });
    apiData.mockRejectedValueOnce(redirect);
    await expect(getPanelLogoUrl(ORG, OWN)).rejects.toBe(redirect);
  });

  it("stays the client company's on a single-shop deployment, without asking the API", async () => {
    isSingleShop.mockReturnValue(true);
    expect(await getPanelLogoUrl(ORG, OWN)).toBe("https://auth.test/branding/orgs/mn/logo");
    expect(apiData).not.toHaveBeenCalled();
  });
});

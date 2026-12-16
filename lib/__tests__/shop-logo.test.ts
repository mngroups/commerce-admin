import { beforeEach, describe, expect, it, vi } from "vitest";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));
const isSingleShop = vi.fn();
vi.mock("@/lib/env", () => ({ isSingleShop }));

const { getPanelLogoUrl } = await import("../shop-logo");
const ORG = { id: "o/1", name: "Toko A" };

describe("getPanelLogoUrl", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("AUTH_PORTAL_URL", "https://auth.test/");
    vi.stubEnv("AUTH_ORG_HINT", "mn");
    isSingleShop.mockReturnValue(false);
    apiData.mockResolvedValue({ custom_logo: true });
  });

  it("is the shop's own logo when its plan has one", async () => {
    expect(await getPanelLogoUrl(ORG)).toBe("https://auth.test/branding/org-logos/o%2F1");
    expect(apiData.mock.calls[0][0]).toBe("/v1/shop/brand");
  });

  it("is Omza's on any other plan, whatever the deployment's own logo", async () => {
    apiData.mockResolvedValue({ custom_logo: false });
    expect(await getPanelLogoUrl(ORG)).toBeNull();
  });

  it("is Omza's when the API does not answer, without a shop or without a portal", async () => {
    apiData.mockRejectedValueOnce(new Error("down"));
    expect(await getPanelLogoUrl(ORG)).toBeNull();
    expect(await getPanelLogoUrl(null)).toBeNull();
    vi.stubEnv("AUTH_PORTAL_URL", "");
    expect(await getPanelLogoUrl(ORG)).toBeNull();
  });

  it("lets a session-expiry redirect through", async () => {
    const redirect = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;replace;/logout;307;",
    });
    apiData.mockRejectedValueOnce(redirect);
    await expect(getPanelLogoUrl(ORG)).rejects.toBe(redirect);
  });

  it("stays the client company's on a single-shop deployment, without asking the API", async () => {
    isSingleShop.mockReturnValue(true);
    expect(await getPanelLogoUrl(ORG)).toBe("https://auth.test/branding/orgs/mn/logo");
    expect(apiData).not.toHaveBeenCalled();
  });
});

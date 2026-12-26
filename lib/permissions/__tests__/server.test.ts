import { beforeEach, describe, expect, it, vi } from "vitest";

const getAuthCheckAction = vi.fn();
const hasSession = vi.fn();

vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  // React.cache only memoizes inside a server request; make it a passthrough.
  cache: <T>(fn: T) => fn,
}));
vi.mock("@/features/auth/actions/auth-check.actions", () => ({ getAuthCheckAction }));
const listOrgs = vi.fn();
vi.mock("@/lib/session", () => ({ hasSession, authFlow: { listOrgs } }));

const { can, canAccessRoute, getActiveOrg, getPermissions, resolveLandingRoute } = await import(
  "../server"
);

// The gate's own rules are tested in @mono/auth; this checks the app's wiring:
// /v1/auth/check as the source, ROUTE_PERMISSIONS as the map, menu order as landing order.
describe("permissions/server", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    hasSession.mockResolvedValue(true);
  });

  it("gates routes and lands everyone on the dashboard", async () => {
    getAuthCheckAction.mockResolvedValue({ user_id: "u1", permissions: ["shop.order:view"] });
    expect(await getPermissions()).toEqual(["shop.order:view"]);
    expect(await canAccessRoute("/pesanan")).toBe(true);
    expect(await canAccessRoute("/pesanan/o1")).toBe(true);
    expect(await can("shop.order:manage")).toBe(false);
    expect(await resolveLandingRoute()).toBe("/dashboard");
  });

  it("lands a platform operator on the Dashboard Platform", async () => {
    getAuthCheckAction.mockResolvedValue({
      user_id: "u1",
      permissions: ["platform.shop:manage", "shop.order:view"],
    });
    expect(await canAccessRoute("/platform")).toBe(true);
    expect(await resolveLandingRoute()).toBe("/platform/dashboard");
  });

  it("lands a billing-only operator on Tagihan toko", async () => {
    getAuthCheckAction.mockResolvedValue({
      user_id: "u1",
      permissions: ["platform.billing:manage"],
    });
    expect(await canAccessRoute("/platform")).toBe(false);
    expect(await resolveLandingRoute()).toBe("/platform/tagihan");
  });

  it("never lands on a platform screen in a single-shop deployment", async () => {
    vi.stubEnv("SINGLE_SHOP", "true");
    getAuthCheckAction.mockResolvedValue({
      user_id: "u1",
      permissions: ["platform.shop:manage"],
    });
    expect(await resolveLandingRoute()).toBe("/dashboard");
    vi.unstubAllEnvs();
  });

  it("lands on the dashboard while permissions are unknown", async () => {
    getAuthCheckAction.mockRejectedValue(new Error("down"));
    expect(await resolveLandingRoute()).toBe("/dashboard");
  });

  it("gates /iklan with shop.order:view", async () => {
    getAuthCheckAction.mockResolvedValue({ user_id: "u1", permissions: ["shop.order:view"] });
    expect(await canAccessRoute("/iklan")).toBe(true);
    getAuthCheckAction.mockResolvedValue({ user_id: "u1", permissions: ["shop.product:manage"] });
    expect(await canAccessRoute("/iklan")).toBe(false);
  });

  it("blocks a mapped route without its permission", async () => {
    getAuthCheckAction.mockResolvedValue({ user_id: "u1", permissions: [] });
    expect(await canAccessRoute("/produk")).toBe(false);
    expect(await canAccessRoute("/dashboard")).toBe(true);
  });

  it("gates Tagihan by its own permission, not the settings one", async () => {
    getAuthCheckAction.mockResolvedValue({ user_id: "u1", permissions: ["shop.billing:view"] });
    expect(await canAccessRoute("/pengaturan/tagihan")).toBe(true);
    expect(await canAccessRoute("/pengaturan")).toBe(false);
  });

  it("keeps Tagihan from a settings-only user", async () => {
    getAuthCheckAction.mockResolvedValue({ user_id: "u1", permissions: ["shop.settings:manage"] });
    expect(await canAccessRoute("/pengaturan")).toBe(true);
    expect(await canAccessRoute("/pengaturan/tagihan")).toBe(false);
  });

  it("skips the check when signed out", async () => {
    hasSession.mockResolvedValue(false);
    expect(await getPermissions()).toBeNull();
    expect(getAuthCheckAction).not.toHaveBeenCalled();
  });

  it("reads the active org from the same check and counts the user's orgs", async () => {
    const org = { id: "o1", name: "PT Maju Jaya" };
    getAuthCheckAction.mockResolvedValue({ user_id: "u1", permissions: [], org });
    listOrgs.mockResolvedValue([org, { id: "o2", name: "CV" }]);
    expect(await getActiveOrg()).toEqual({ org, orgCount: 2 });
  });

  it("skips the org list when the token has no org", async () => {
    getAuthCheckAction.mockResolvedValue({ user_id: "u1", permissions: [], org: null });
    expect(await getActiveOrg()).toEqual({ org: null, orgCount: 0 });
    expect(listOrgs).not.toHaveBeenCalled();
  });

  it("degrades to the plain brand when signed out or the BE fails", async () => {
    hasSession.mockResolvedValue(false);
    expect(await getActiveOrg()).toEqual({ org: null, orgCount: 0 });

    hasSession.mockResolvedValue(true);
    getAuthCheckAction.mockRejectedValue(new Error("down"));
    expect(await getActiveOrg()).toEqual({ org: null, orgCount: 0 });

    const org = { id: "o1", name: "A" };
    getAuthCheckAction.mockResolvedValue({ user_id: "u1", permissions: [], org });
    listOrgs.mockRejectedValue(new Error("down"));
    expect(await getActiveOrg()).toEqual({ org, orgCount: 1 });
  });

  it("lets a session-expiry redirect through", async () => {
    const redirect = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;replace;/logout?reason=session_expired;307;",
    });
    getAuthCheckAction.mockRejectedValue(redirect);
    await expect(getActiveOrg()).rejects.toBe(redirect);
  });
});

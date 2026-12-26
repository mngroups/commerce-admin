import { cleanup, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const cookieGet = vi.fn();
const headersGet = vi.fn();
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ get: cookieGet })),
  headers: vi.fn(async () => ({ get: headersGet })),
}));
const server = {
  canAccessRoute: vi.fn(),
  getPermissions: vi.fn(),
  resolveLandingRoute: vi.fn(),
  getActiveOrg: vi.fn(),
};
vi.mock("@/lib/permissions/server", () => server);
const getPageTheme = vi.fn();
vi.mock("@/lib/org-theme", () => ({ getPageTheme }));
const getPanelLogoUrl = vi.fn();
vi.mock("@/lib/shop-logo", () => ({ getPanelLogoUrl }));
const env = {
  isSingleShop: vi.fn(() => false),
  getSupportConfig: vi.fn((): { whatsapp: string; hours: string | null } | null => null),
};
vi.mock("@/lib/env", () => env);
const getActiveShop = vi.fn();
vi.mock("@/features/shop-switch/active-shop", () => ({ getActiveShop }));
vi.mock("@/features/shop-switch/components/choose-shop-page", () => ({
  ChooseShopPage: ({ shops }: { shops: { name: string }[] }) => (
    <p>Pilih toko: {shops.map((shop) => shop.name).join(", ")}</p>
  ),
}));
vi.mock("@/features/shop-switch/components/no-shop-page", () => ({
  NoShopPage: ({ operator }: { operator: { href: string; label: string } | null }) => (
    <p data-operator={operator?.href ?? ""}>Belum ada toko untuk akun ini</p>
  ),
}));
vi.mock("@/features/shop-switch/components/shop-list-error", () => ({
  ShopListError: () => <p>Daftar toko tidak dapat dimuat</p>,
}));
vi.mock("@/features/shop-switch/components/active-shop-sync", () => ({
  ActiveShopSync: ({ shopId }: { shopId: string }) => <p>Menyimpan toko {shopId}</p>,
}));
vi.mock("@/features/shop-switch/components/active-shop-guard", () => ({
  ActiveShopGuard: () => <span data-testid="active-shop-guard" />,
}));
vi.mock("@/features/shop/shop-context", () => ({
  ShopProvider: ({
    children,
    shopId,
    singleShop,
  }: {
    children: React.ReactNode;
    shopId: string | null;
    singleShop: boolean;
  }) => (
    <div data-testid="shop" data-shop-id={shopId ?? ""} data-single-shop={String(singleShop)}>
      {children}
    </div>
  ),
}));
vi.mock("@/features/auth/components/protected-page", () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock("@/features/app-shell/components/app-shell", () => ({
  AppShell: ({
    children,
    userName,
    org,
    orgCount,
    companyLogoUrl,
    support,
    shop,
    shops,
  }: {
    children: React.ReactNode;
    userName: string;
    org: { name: string } | null;
    orgCount: number;
    companyLogoUrl: string | null;
    support: { whatsapp: string } | null;
    shop: { name: string } | null;
    shops: unknown[];
  }) => (
    <div
      data-testid="app-shell"
      data-shop={shop?.name ?? ""}
      data-shop-count={shops.length}
      data-user-name={userName}
      data-org={org?.name ?? ""}
      data-org-count={orgCount}
      data-logo={companyLogoUrl ?? ""}
      data-support={support?.whatsapp ?? ""}
    >
      {children}
    </div>
  ),
}));

const { default: ProtectedLayout, generateViewport } = await import("../layout");

const SHOP_A = { id: "s-a", name: "Toko A", slug: "toko-a", logo_url: null };
const SHOP_B = { id: "s-b", name: "Toko B", slug: "toko-b", logo_url: null };
/** Cookie values by name; any other cookie is absent. */
function cookieValues(values: Record<string, string>) {
  cookieGet.mockImplementation((name: string) =>
    name in values ? { value: values[name] } : undefined
  );
}

describe("protected layout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getPageTheme.mockResolvedValue({ dark: false, heroColor: null, tokens: {} });
    server.getPermissions.mockResolvedValue(["shop.order:view"]);
    server.resolveLandingRoute.mockResolvedValue("/pesanan");
    server.getActiveOrg.mockResolvedValue({ org: { id: "o1", name: "PT A" }, orgCount: 2 });
    getActiveShop.mockResolvedValue({ shop: SHOP_A, shops: [SHOP_A], orgWide: false });
    cookieGet.mockReturnValue(undefined);
    env.isSingleShop.mockReturnValue(false);
  });

  it("colors the browser bar only for an organization with its own color", async () => {
    expect(await generateViewport()).toEqual({});
    getPageTheme.mockResolvedValue({ dark: true, heroColor: "#e11d48", tokens: {} });
    expect(await generateViewport()).toEqual({ themeColor: "#e11d48" });
  });

  it("applies the theme after a navigation without a full load, and removes it on leaving", async () => {
    headersGet.mockReturnValue(null);
    const tokens = { "--primary": "#e11d48" };
    getPageTheme.mockResolvedValue({ dark: true, heroColor: "#e11d48", tokens });
    const root = document.documentElement;
    const view = render(await ProtectedLayout({ children: <p>page</p> }));
    expect(root).toHaveClass("dark");
    expect(root.style.getPropertyValue("--primary")).toBe("#e11d48");
    view.unmount();
    expect(root).not.toHaveClass("dark");
    expect(root.style.getPropertyValue("--primary")).toBe("");
  });

  it("hands the active org to the shell", async () => {
    headersGet.mockReturnValue(null);
    render(await ProtectedLayout({ children: <p>page</p> }));
    const shell = screen.getByTestId("app-shell");
    expect(shell).toHaveAttribute("data-org", "PT A");
    expect(shell).toHaveAttribute("data-org-count", "2");
  });

  it("hands the shell the support number, when the deployment has one", async () => {
    headersGet.mockReturnValue(null);
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByTestId("app-shell")).toHaveAttribute("data-support", "");
    cleanup();
    env.getSupportConfig.mockReturnValueOnce({ whatsapp: "6281234567890", hours: null });
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByTestId("app-shell")).toHaveAttribute("data-support", "6281234567890");
  });

  it("hands the shell the logo of the active shop", async () => {
    headersGet.mockReturnValue(null);
    getPanelLogoUrl.mockResolvedValue("https://auth.test/logo");
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(getPanelLogoUrl).toHaveBeenCalledWith({ id: "o1", name: "PT A" }, SHOP_A);
    expect(screen.getByTestId("app-shell")).toHaveAttribute("data-logo", "https://auth.test/logo");
  });

  it("keeps the org as the shop on a jual-putus deployment, without a shop list", async () => {
    headersGet.mockReturnValue(null);
    env.isSingleShop.mockReturnValue(true);
    render(await ProtectedLayout({ children: <p>page</p> }));
    const shop = screen.getByTestId("shop");
    expect(shop).toHaveAttribute("data-shop-id", "o1");
    expect(shop).toHaveAttribute("data-single-shop", "true");
    expect(getActiveShop).not.toHaveBeenCalled();
    expect(screen.getByText("page")).toBeInTheDocument();
    expect(screen.getByTestId("app-shell")).toHaveAttribute("data-shop-count", "0");
  });

  it("provides the active shop's id (not the org's) and hands the shell the shop list", async () => {
    headersGet.mockReturnValue(null);
    cookieValues({ mc_active_shop: "s-b" });
    getActiveShop.mockResolvedValue({ shop: SHOP_B, shops: [SHOP_A, SHOP_B], orgWide: true });
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByTestId("shop")).toHaveAttribute("data-shop-id", "s-b");
    expect(screen.getByTestId("shop")).toHaveAttribute("data-single-shop", "false");
    const shell = screen.getByTestId("app-shell");
    expect(shell).toHaveAttribute("data-shop", "Toko B");
    expect(shell).toHaveAttribute("data-shop-count", "2");
    expect(screen.getByText("page")).toBeInTheDocument();
  });

  it("uses the only shop when none is saved", async () => {
    headersGet.mockReturnValue(null);
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByTestId("shop")).toHaveAttribute("data-shop-id", "s-a");
    expect(screen.getByText("page")).toBeInTheDocument();
  });

  it("guards against another tab's shop switch only while a shop of the list is managed", async () => {
    const guarded = () => screen.queryByTestId("active-shop-guard") !== null;
    headersGet.mockReturnValue(null);
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(guarded()).toBe(true);
    cleanup();
    // Several shops and none chosen: nothing to guard yet.
    getActiveShop.mockResolvedValue({ shop: null, shops: [SHOP_A, SHOP_B], orgWide: true });
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(guarded()).toBe(false);
    cleanup();
    // Operator screens act on the org, not the cookie's shop.
    headersGet.mockReturnValue("/platform/toko");
    server.canAccessRoute.mockResolvedValue(true);
    getActiveShop.mockResolvedValue({ shop: SHOP_A, shops: [SHOP_A], orgWide: false });
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(guarded()).toBe(false);
    cleanup();
    // Jual putus has no shop list.
    headersGet.mockReturnValue(null);
    env.isSingleShop.mockReturnValue(true);
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(guarded()).toBe(false);
  });

  it("says so in place of the page when the member has no shop", async () => {
    headersGet.mockReturnValue("/pesanan");
    server.canAccessRoute.mockResolvedValue(true);
    getActiveShop.mockResolvedValue({ shop: null, shops: [], orgWide: false });
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByText("Belum ada toko untuk akun ini")).toBeInTheDocument();
    expect(screen.queryByText("page")).not.toBeInTheDocument();
    expect(screen.getByTestId("shop")).toHaveAttribute("data-shop-id", "");
  });

  it("asks to pick a shop when there are several and none is chosen", async () => {
    headersGet.mockReturnValue("/pesanan");
    server.canAccessRoute.mockResolvedValue(true);
    getActiveShop.mockResolvedValue({ shop: null, shops: [SHOP_A, SHOP_B], orgWide: true });
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByText("Pilih toko: Toko A, Toko B")).toBeInTheDocument();
    expect(screen.queryByText("page")).not.toBeInTheDocument();
    expect(screen.getByTestId("shop")).toHaveAttribute("data-shop-id", "");
    expect(screen.getByTestId("app-shell")).toHaveAttribute("data-shop", "");
  });

  it("lets an operator without a shop open the operator screens", async () => {
    headersGet.mockReturnValue("/platform/toko");
    server.canAccessRoute.mockResolvedValue(true);
    getActiveShop.mockResolvedValue({ shop: null, shops: [], orgWide: false });
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByText("page")).toBeInTheDocument();
    expect(screen.queryByText("Belum ada toko untuk akun ini")).not.toBeInTheDocument();
    // Operator data is keyed by the org.
    expect(screen.getByTestId("shop")).toHaveAttribute("data-shop-id", "o1");
  });

  it("skips the pick and the stale-shop fix on operator screens", async () => {
    headersGet.mockReturnValue("/platform/tagihan");
    server.canAccessRoute.mockResolvedValue(true);
    getActiveShop.mockResolvedValue({ shop: null, shops: [SHOP_A, SHOP_B], orgWide: true });
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByText("page")).toBeInTheDocument();
    cleanup();
    cookieValues({ mc_active_shop: "s-gone" });
    getActiveShop.mockResolvedValue({ shop: SHOP_A, shops: [SHOP_A], orgWide: false });
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByText("page")).toBeInTheDocument();
    expect(screen.getByTestId("app-shell")).toHaveAttribute("data-shop", "");
  });

  it("points an operator without a shop to the operator screens from a seller page", async () => {
    headersGet.mockReturnValue("/dashboard");
    server.canAccessRoute.mockResolvedValue(true);
    getActiveShop.mockResolvedValue({ shop: null, shops: [], orgWide: false });
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByText("Belum ada toko untuk akun ini")).toHaveAttribute(
      "data-operator",
      "/platform/dashboard"
    );
    cleanup();
    server.canAccessRoute.mockImplementation(
      async (path: string) => path !== "/platform/dashboard" && path !== "/platform/toko"
    );
    getActiveShop.mockResolvedValue({ shop: null, shops: [], orgWide: false });
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByText("Belum ada toko untuk akun ini")).toHaveAttribute(
      "data-operator",
      "/platform/tagihan"
    );
    cleanup();
    server.canAccessRoute.mockImplementation(async (path: string) => !path.startsWith("/platform"));
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByText("Belum ada toko untuk akun ini")).toHaveAttribute("data-operator", "");
  });

  it("offers a retry in place of a seller page when the shop list fails, and asks again", async () => {
    headersGet.mockReturnValue("/pesanan");
    server.canAccessRoute.mockResolvedValue(true);
    getActiveShop.mockRejectedValueOnce(new Error("timeout"));
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByText("Daftar toko tidak dapat dimuat")).toBeInTheDocument();
    expect(screen.queryByText("page")).not.toBeInTheDocument();
    expect(screen.getByTestId("app-shell")).toBeInTheDocument();
    expect(screen.getByTestId("shop")).toHaveAttribute("data-shop-id", "");
    cleanup();
    // "Coba lagi" re-renders the layout: the list is asked for again.
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(getActiveShop).toHaveBeenCalledTimes(2);
    expect(screen.getByText("page")).toBeInTheDocument();
  });

  it("keeps operator screens up when the shop list fails", async () => {
    headersGet.mockReturnValue("/platform/toko");
    server.canAccessRoute.mockResolvedValue(true);
    getActiveShop.mockRejectedValueOnce(new Error("timeout"));
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByText("page")).toBeInTheDocument();
  });

  it("lets a session-expiry redirect from the shop list through", async () => {
    headersGet.mockReturnValue("/pesanan");
    const redirect = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;replace;/logout;307;",
    });
    getActiveShop.mockRejectedValueOnce(redirect);
    await expect(ProtectedLayout({ children: <p>page</p> })).rejects.toBe(redirect);
  });

  it("replaces a saved shop that is no longer the member's before showing the page", async () => {
    headersGet.mockReturnValue(null);
    cookieValues({ mc_active_shop: "s-gone" });
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByText("Menyimpan toko s-a")).toBeInTheDocument();
    expect(screen.queryByText("page")).not.toBeInTheDocument();
    expect(screen.getByTestId("shop")).toHaveAttribute("data-shop-id", "");
  });

  it("provides no shop without an active org", async () => {
    headersGet.mockReturnValue(null);
    server.getActiveOrg.mockResolvedValue({ org: null, orgCount: 0 });
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByTestId("shop")).toHaveAttribute("data-shop-id", "");
    expect(getActiveShop).not.toHaveBeenCalled();
  });

  it("renders an allowed page", async () => {
    cookieValues({ sidebar_state: "false" });
    headersGet.mockReturnValue("/pesanan");
    server.canAccessRoute.mockResolvedValue(true);
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByText("page")).toBeInTheDocument();
  });

  it("skips the gate when the pathname is unknown", async () => {
    headersGet.mockReturnValue(null);
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(server.canAccessRoute).not.toHaveBeenCalled();
    expect(screen.getByText("page")).toBeInTheDocument();
  });

  it("uses a neutral display name when the username cookie is missing", async () => {
    cookieGet.mockReturnValue(undefined);
    headersGet.mockReturnValue(null);
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByTestId("app-shell")).toHaveAttribute("data-user-name", "Pengguna");
  });

  it("shows the restricted page for a blocked route", async () => {
    headersGet.mockReturnValue("/pesanan");
    server.canAccessRoute.mockResolvedValue(false);
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByText("Anda tidak memiliki akses ke halaman ini.")).toBeInTheDocument();
  });

  it("offers logout when no menu is reachable at all", async () => {
    headersGet.mockReturnValue("/pesanan");
    server.canAccessRoute.mockResolvedValue(false);
    server.resolveLandingRoute.mockResolvedValue(null);
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByText(/belum memiliki akses/)).toBeInTheDocument();
  });
});

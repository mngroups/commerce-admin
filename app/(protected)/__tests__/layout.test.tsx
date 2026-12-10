import { render, screen } from "@testing-library/react";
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
const env = { isSingleShop: vi.fn(() => false) };
vi.mock("@/lib/env", () => env);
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
  }: {
    children: React.ReactNode;
    userName: string;
    org: { name: string } | null;
    orgCount: number;
  }) => (
    <div
      data-testid="app-shell"
      data-user-name={userName}
      data-org={org?.name ?? ""}
      data-org-count={orgCount}
    >
      {children}
    </div>
  ),
}));

const { default: ProtectedLayout } = await import("../layout");

describe("protected layout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    server.getPermissions.mockResolvedValue(["shop.order:view"]);
    server.resolveLandingRoute.mockResolvedValue("/pesanan");
    server.getActiveOrg.mockResolvedValue({ org: { id: "o1", name: "PT A" }, orgCount: 2 });
  });

  it("hands the active org to the shell", async () => {
    headersGet.mockReturnValue(null);
    render(await ProtectedLayout({ children: <p>page</p> }));
    const shell = screen.getByTestId("app-shell");
    expect(shell).toHaveAttribute("data-org", "PT A");
    expect(shell).toHaveAttribute("data-org-count", "2");
  });

  it("provides the active shop and the deployment mode", async () => {
    headersGet.mockReturnValue(null);
    env.isSingleShop.mockReturnValue(true);
    render(await ProtectedLayout({ children: <p>page</p> }));
    const shop = screen.getByTestId("shop");
    expect(shop).toHaveAttribute("data-shop-id", "o1");
    expect(shop).toHaveAttribute("data-single-shop", "true");
  });

  it("provides no shop without an active org", async () => {
    headersGet.mockReturnValue(null);
    server.getActiveOrg.mockResolvedValue({ org: null, orgCount: 0 });
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByTestId("shop")).toHaveAttribute("data-shop-id", "");
  });

  it("renders an allowed page", async () => {
    cookieGet.mockReturnValue({ value: "false" });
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

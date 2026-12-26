import { PermissionsProvider } from "@mono/auth/react";
import type { AppShellProps } from "@mono/ui";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ShopProvider } from "@/features/shop/shop-context";
import { ROUTE_PERMISSIONS } from "@/lib/permissions/routes";

const logout = vi.fn();
vi.mock("@/features/auth/hooks/use-auth", () => ({
  useAuth: () => ({ login: vi.fn(), isLoggingIn: false, logout, isLoggingOut: false }),
}));
let pathname = "/pesanan";
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  usePathname: () => pathname,
}));
vi.mock("@mono/ui", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@mono/ui")>();
  return {
    ...actual,
    AppShell: ({
      menu,
      bottomNav,
      onLogout,
      onOpenChange,
      pathname,
      appVersion,
      headerActions,
      children,
    }: AppShellProps) => (
      <div data-pathname={pathname}>
        {headerActions && <div data-testid="header-actions">{headerActions}</div>}
        <span data-testid="app-version">{appVersion}</span>
        <nav aria-label="Menu">
          {menu.map((item) =>
            "children" in item ? (
              <div key={item.label} role="group" aria-label={item.label}>
                {item.children.map((child) => (
                  <span key={child.href}>{child.label}</span>
                ))}
              </div>
            ) : (
              <span key={item.label}>{item.label}</span>
            )
          )}
        </nav>
        <nav aria-label="Navigasi mobile">
          {bottomNav?.map((item) => (
            <span key={item.href}>{item.label}</span>
          ))}
        </nav>
        <button type="button" onClick={onLogout}>
          Keluar
        </button>
        <button type="button" onClick={() => onOpenChange?.(false)}>
          Ciutkan sidebar
        </button>
        {children}
      </div>
    ),
  };
});

vi.mock("@/features/shop-switch/components/shop-switcher", () => ({
  ShopSwitcher: ({ shops, activeId }: { shops: { name: string }[]; activeId: string }) => (
    <span data-testid="shop-switcher" data-active={activeId}>
      {shops.map((shop) => shop.name).join(", ")}
    </span>
  ),
}));
vi.mock("@/features/shop/components/ended-banner", () => ({
  EndedBanner: () => <p>banner berakhir</p>,
}));
vi.mock("@/features/shop/components/frozen-banner", () => ({
  FrozenBanner: () => <p>banner toko</p>,
}));

const { AppShell } = await import("../app-shell");

const SHOP_A = { id: "s1", name: "Kopi Senja", slug: "kopi-senja", logo_url: null };
const SHOP_B = { id: "s2", name: "Teh Pagi", slug: "teh-pagi", logo_url: null };

const ALL = [
  "shop.product:manage",
  "shop.order:view",
  "shop.customer:view",
  "shop.voucher:manage",
  "shop.settings:manage",
  "shop.billing:view",
  "platform.shop:manage",
  "platform.billing:manage",
  "platform.addon:manage",
  "platform.plan:manage",
];

const SUPPORT = { whatsapp: "6281234567890", hours: null };

function renderShell(
  permissions: string[] | null,
  singleShop = false,
  support: typeof SUPPORT | null = null
) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <ShopProvider shopId="s1" singleShop={singleShop}>
        <PermissionsProvider permissions={permissions} routes={ROUTE_PERMISSIONS}>
          <AppShell
            defaultOpen
            userName="budi"
            org={{ id: "s1", name: "Kopi Senja" }}
            support={support}
          >
            <p>page</p>
          </AppShell>
        </PermissionsProvider>
      </ShopProvider>
    </QueryClientProvider>
  );
}

function renderShops(
  shop: typeof SHOP_A | null,
  shops: (typeof SHOP_A)[],
  support: typeof SUPPORT | null = null
) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <ShopProvider shopId={shop?.id ?? null} singleShop={false}>
        <PermissionsProvider permissions={ALL} routes={ROUTE_PERMISSIONS}>
          <AppShell
            defaultOpen
            userName="budi"
            org={{ id: "o1", name: "Flowkind" }}
            support={support}
            shop={shop}
            shops={shops}
          >
            <p>page</p>
          </AppShell>
        </PermissionsProvider>
      </ShopProvider>
    </QueryClientProvider>
  );
}

const group = (name: string) => within(screen.getByRole("group", { name }));
const mobileTabs = () =>
  within(screen.getByRole("navigation", { name: "Navigasi mobile" }))
    .getAllByText(/./)
    .map((el) => el.textContent);

describe("AppShell", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    pathname = "/pesanan";
    document.cookie = "sidebar_state=; max-age=0";
  });

  it("shows the app version in the account menu", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_VERSION", "0.1.0");
    renderShell(ALL);
    expect(screen.getByTestId("app-version")).toHaveTextContent("0.1.0");
    vi.unstubAllEnvs();
  });

  it("groups the menu by module", () => {
    renderShell(ALL);
    expect(screen.getByText("page")).toBeInTheDocument();
    expect(
      within(screen.getByRole("navigation", { name: "Menu" })).getByText("Dashboard")
    ).toBeInTheDocument();
    expect(group("Penjualan").getByText("Pesanan")).toBeInTheDocument();
    expect(group("Katalog & Stok").getByText("Produk")).toBeInTheDocument();
    expect(group("Katalog & Stok").getByText("Kategori")).toBeInTheDocument();
    expect(group("Katalog & Stok").getByText("Stok")).toBeInTheDocument();
    expect(group("Katalog & Stok").getByText("Riwayat stok")).toBeInTheDocument();
    expect(group("Pelanggan").getByText("Pelanggan")).toBeInTheDocument();
    expect(group("Pemasaran").getByText("Voucher")).toBeInTheDocument();
    expect(group("Pengaturan").getByText("Toko")).toBeInTheDocument();
    expect(group("Pengaturan").getByText("Paket")).toBeInTheDocument();
    for (const label of [
      "Dashboard Platform",
      "Daftar toko",
      "Tagihan toko",
      "Tema toko",
      "Add-ons toko",
    ]) {
      expect(group("Platform").getByText(label)).toBeInTheDocument();
      expect(group("Pengaturan").queryByText(label)).not.toBeInTheDocument();
    }
    expect(group("Pengaturan").getByText("Tampilan toko")).toBeInTheDocument();
    expect(group("Pengaturan").getByText("Tagihan")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Menu" }).parentElement).toHaveAttribute(
      "data-pathname",
      "/pesanan"
    );
  });

  it("renders no top bar without a support number", () => {
    renderShell(ALL);
    expect(screen.queryByTestId("header-actions")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Bantuan" })).not.toBeInTheDocument();
  });

  it("shows Bantuan to everyone, staff without settings included", () => {
    renderShell(["shop.order:view"], false, SUPPORT);
    const bar = screen.getByTestId("header-actions");
    expect(within(bar).getByRole("button", { name: "Bantuan" })).toBeInTheDocument();
  });

  it("shows no shop switcher to a member with one shop", () => {
    renderShops(SHOP_A, [SHOP_A]);
    expect(screen.queryByTestId("shop-switcher")).not.toBeInTheDocument();
    expect(screen.queryByTestId("header-actions")).not.toBeInTheDocument();
  });

  it("puts the shop switcher in the top bar for a member with several shops", () => {
    renderShops(SHOP_B, [SHOP_A, SHOP_B], SUPPORT);
    const bar = within(screen.getByTestId("header-actions"));
    expect(bar.getByTestId("shop-switcher")).toHaveTextContent("Kopi Senja, Teh Pagi");
    expect(bar.getByTestId("shop-switcher")).toHaveAttribute("data-active", "s2");
    expect(bar.getByRole("button", { name: "Bantuan" })).toBeInTheDocument();
  });

  it("shows no switcher and no shop banner while no shop is chosen", () => {
    renderShops(null, [SHOP_A, SHOP_B]);
    expect(screen.queryByTestId("shop-switcher")).not.toBeInTheDocument();
    expect(screen.queryByText("banner toko")).not.toBeInTheDocument();
    expect(screen.queryByText("banner berakhir")).not.toBeInTheDocument();
    expect(screen.getByText("page")).toBeInTheDocument();
  });

  it("shows the shop banner once a shop is active", () => {
    renderShops(SHOP_A, [SHOP_A]);
    expect(screen.getByText("banner toko")).toBeInTheDocument();
    expect(screen.getByText("banner berakhir")).toBeInTheDocument();
  });

  it("shows Staf only to who may manage staff", () => {
    const { unmount } = renderShell(["shop.settings:manage", "shop.staff:manage"]);
    expect(group("Pengaturan").getByText("Staf")).toBeInTheDocument();
    unmount();
    renderShell(["shop.settings:manage"]);
    expect(group("Pengaturan").queryByText("Staf")).not.toBeInTheDocument();
  });

  it("shows Analisis only to who may view orders", () => {
    const menu = () => within(screen.getByRole("navigation", { name: "Menu" }));
    const { unmount } = renderShell(["shop.order:view"]);
    expect(menu().getByText("Analisis")).toBeInTheDocument();
    unmount();
    renderShell(["shop.product:manage"]);
    expect(menu().queryByText("Analisis")).not.toBeInTheDocument();
  });

  it("lists Iklan right after Analisis, for who may view orders", () => {
    const menu = () => within(screen.getByRole("navigation", { name: "Menu" }));
    const { unmount } = renderShell(["shop.order:view"]);
    const labels = menu()
      .getAllByText(/./)
      .map((el) => el.textContent);
    expect(labels.indexOf("Iklan")).toBe(labels.indexOf("Analisis") + 1);
    unmount();
    renderShell(["shop.product:manage"]);
    expect(menu().queryByText("Iklan")).not.toBeInTheDocument();
  });

  it("puts the daily pages in the mobile bottom nav", () => {
    renderShell(ALL);
    expect(mobileTabs()).toEqual(["Dashboard", "Pesanan", "Produk", "Pelanggan"]);
  });

  it("hides entries and tabs the user can't open", () => {
    renderShell(["shop.order:view"]);
    expect(screen.queryByText("Produk")).not.toBeInTheDocument();
    expect(screen.queryByText("Daftar toko")).not.toBeInTheDocument();
    // Order staff may read the plan (as the API allows), nothing else under Pengaturan.
    expect(group("Pengaturan").getByText("Paket")).toBeInTheDocument();
    expect(group("Pengaturan").queryByText("Toko")).not.toBeInTheDocument();
    expect(mobileTabs()).toEqual(["Dashboard", "Pesanan"]);
  });

  it("menu item only with platform.addon:manage", () => {
    renderShell(ALL.filter((p) => p !== "platform.addon:manage"));
    expect(group("Platform").getByText("Tema toko")).toBeInTheDocument();
    expect(screen.queryByText("Add-ons toko")).not.toBeInTheDocument();
  });

  it("shows Paket & harga only with platform.plan:manage, SaaS only", () => {
    const { unmount } = renderShell(ALL.filter((p) => p !== "platform.plan:manage"));
    expect(group("Platform").getByText("Daftar toko")).toBeInTheDocument();
    expect(screen.queryByText("Paket & harga")).not.toBeInTheDocument();
    unmount();
    renderShell(ALL);
    expect(group("Platform").getByText("Paket & harga")).toBeInTheDocument();
  });

  it("hides Paket & harga in a single-shop deployment", () => {
    renderShell(["platform.plan:manage"], true);
    expect(screen.queryByText("Paket & harga")).not.toBeInTheDocument();
  });

  it("puts the Platform group first, with only the screens the operator may open", () => {
    renderShell(["platform.billing:manage", "shop.order:view"]);
    const entries = within(screen.getByRole("navigation", { name: "Menu" }))
      .getAllByText(/./)
      .map((el) => el.textContent);
    expect(entries[0]).toBe("Tagihan toko");
    expect(group("Platform").queryByText("Dashboard Platform")).not.toBeInTheDocument();
  });

  it("gives an operator without a shop a flat platform menu, no seller Dashboard", () => {
    renderShell(ALL.filter((p) => p.startsWith("platform.")));
    const entries = within(screen.getByRole("navigation", { name: "Menu" }))
      .getAllByText(/./)
      .map((el) => el.textContent);
    expect(entries).toEqual([
      "Dashboard Platform",
      "Daftar toko",
      "Tagihan toko",
      "Paket & harga",
      "Add-ons toko",
      "Tema toko",
      "Panduan",
    ]);
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
    expect(mobileTabs()).toEqual(["Dashboard", "Toko", "Tagihan", "Add-ons"]);
  });

  it("keeps the seller menu while permissions are unknown", () => {
    renderShell(null);
    expect(group("Penjualan").getByText("Pesanan")).toBeInTheDocument();
    expect(mobileTabs()).toEqual(["Dashboard", "Pesanan", "Produk", "Pelanggan"]);
  });

  it("shows no Platform group to a seller", () => {
    renderShell(["shop.order:view", "shop.settings:manage"]);
    expect(screen.queryByRole("group", { name: "Platform" })).not.toBeInTheDocument();
  });

  it("drops the platform shop list in a single-shop deployment", () => {
    renderShell(ALL, true);
    expect(screen.queryByRole("group", { name: "Platform" })).not.toBeInTheDocument();
    expect(screen.queryByText("Daftar toko")).not.toBeInTheDocument();
    expect(screen.queryByText("Tampilan toko")).not.toBeInTheDocument();
    expect(screen.queryByText("Paket")).not.toBeInTheDocument();
    expect(screen.queryByText("Tagihan toko")).not.toBeInTheDocument();
    expect(screen.queryByText("Tema toko")).not.toBeInTheDocument();
    expect(screen.queryByText("Add-ons toko")).not.toBeInTheDocument();
    expect(group("Pengaturan").getByText("Toko")).toBeInTheDocument();
    expect(group("Pengaturan").getByText("Tagihan")).toBeInTheDocument();
  });

  it("shows Panduan to every user, last in the menu, not in the bottom nav", () => {
    renderShell([]);
    const entries = within(screen.getByRole("navigation", { name: "Menu" }))
      .getAllByText(/./)
      .map((el) => el.textContent);
    expect(entries.at(-1)).toBe("Panduan");
    expect(mobileTabs()).not.toContain("Panduan");
  });

  it("shows only Tagihan under Pengaturan to a billing-only user", () => {
    renderShell(["shop.billing:view"]);
    expect(group("Pengaturan").getByText("Tagihan")).toBeInTheDocument();
    expect(group("Pengaturan").queryByText("Toko")).not.toBeInTheDocument();
  });

  it("shows Add-ons to who may buy them, between Pemasaran and Pengaturan, SaaS only", () => {
    renderShell(["shop.addon:manage", "shop.voucher:manage", "shop.settings:manage"]);
    const entries = within(screen.getByRole("navigation", { name: "Menu" }))
      .getAllByText(/./)
      .map((el) => el.textContent);
    // Group labels are not entries: Voucher is under Pemasaran, Toko under Pengaturan.
    const at = entries.indexOf("Add-ons");
    expect(at).toBe(entries.indexOf("Voucher") + 1);
    expect(entries[at + 1]).toBe("Toko");
  });

  it("hides Add-ons without shop.addon:manage and in a single-shop deployment", () => {
    renderShell(ALL);
    expect(screen.queryByText("Add-ons")).not.toBeInTheDocument();
    renderShell(["shop.addon:manage"], true);
    expect(screen.queryByText("Add-ons")).not.toBeInTheDocument();
  });

  it("logs out", () => {
    renderShell(null);
    fireEvent.click(screen.getByRole("button", { name: "Keluar" }));
    expect(logout).toHaveBeenCalled();
  });

  it("persists the sidebar's open state", () => {
    renderShell(null);
    fireEvent.click(screen.getByRole("button", { name: "Ciutkan sidebar" }));
    expect(document.cookie).toContain("sidebar_state=false");
  });
});

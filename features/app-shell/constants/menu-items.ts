import type { AppShellEntry, AppShellNavItem } from "@mono/ui";
import {
  BarChart3,
  BookOpen,
  Boxes,
  Building2,
  LayoutDashboard,
  Megaphone,
  Package,
  Palette,
  ReceiptText,
  Settings,
  ShoppingBag,
  Sparkles,
  Store,
  Tags,
  Users,
} from "lucide-react";

/** MN operators' Dashboard Platform: hidden in a single-shop deployment. */
export const PLATFORM_HREF = "/platform/dashboard";

/** The platform (MN operator) shop list: hidden in a single-shop deployment. */
export const PLATFORM_SHOPS_HREF = "/platform/toko";

/** The Omza storefront editor: hidden in a single-shop deployment, which has its own store. */
export const STOREFRONT_HREF = "/tampilan-toko";

/** The shop's Omza plan: hidden in a single-shop deployment, which has none. */
export const PLAN_HREF = "/pengaturan/paket";

/** MN operators' invoices to every shop: hidden in a single-shop deployment. */
export const PLATFORM_BILLING_HREF = "/platform/tagihan";

/** Custom storefront themes, run by MN operators: hidden in a single-shop deployment. */
export const PLATFORM_THEMES_HREF = "/platform/tema";

/** Paid one-off services from MN (first: ads setup): hidden in a single-shop deployment. */
export const ADDONS_HREF = "/add-ons";

/** MN operators' add-on queue and catalog: hidden in a single-shop deployment. */
export const PLATFORM_ADDONS_HREF = "/platform/add-ons";

/** MN operators' plan prices, limits and features: hidden in a single-shop deployment. */
export const PLATFORM_PLANS_HREF = "/platform/paket";

/** Visits and sales over 7/30/90 days (growth stage 2). */
export const ANALYTICS_HREF = "/analisis";

/** Sales per ad campaign and ad (Tumbuh and up). */
export const ADS_HREF = "/iklan";

/** The Panduan page: open to every signed-in user, so it has no entry in ROUTE_PERMISSIONS. */
export const GUIDE_HREF = "/panduan";

/** Menu entries a single-shop (jual putus) deployment never shows. */
export const SAAS_ONLY_HREFS: readonly string[] = [
  PLATFORM_HREF,
  PLATFORM_SHOPS_HREF,
  PLATFORM_BILLING_HREF,
  PLATFORM_THEMES_HREF,
  STOREFRONT_HREF,
  PLAN_HREF,
  ADDONS_HREF,
  PLATFORM_ADDONS_HREF,
  PLATFORM_PLANS_HREF,
];

/** The MN operator screens, daily work first. */
const PLATFORM_ITEMS: AppShellNavItem[] = [
  { label: "Dashboard Platform", href: PLATFORM_HREF, icon: LayoutDashboard },
  { label: "Daftar toko", href: PLATFORM_SHOPS_HREF, icon: Store },
  { label: "Tagihan toko", href: PLATFORM_BILLING_HREF, icon: ReceiptText },
  { label: "Paket & harga", href: PLATFORM_PLANS_HREF, icon: Tags },
  { label: "Add-ons toko", href: PLATFORM_ADDONS_HREF, icon: Sparkles },
  { label: "Tema toko", href: PLATFORM_THEMES_HREF, icon: Palette },
];

const GUIDE_ITEM: AppShellNavItem = { label: "Panduan", href: GUIDE_HREF, icon: BookOpen };

/**
 * Sidebar entries, top to bottom, grouped by module so project 5 can add a "Channel" group
 * without reshaping the menu. The order is also the post-login landing order: "/" sends the
 * user to the first entry they may open (see `resolveLandingRoute`). Gate an entry by adding
 * its route to `lib/permissions/routes.ts::ROUTE_PERMISSIONS`.
 */
export const MENU_ITEMS: AppShellEntry[] = [
  // MN operators only (every page is gated by a platform permission); first, so they land there.
  {
    kind: "group",
    id: "platform",
    label: "Platform",
    icon: Building2,
    children: PLATFORM_ITEMS.map(({ label, href }) => ({ label, href })),
  },
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Analisis", href: ANALYTICS_HREF, icon: BarChart3 },
  { label: "Iklan", href: ADS_HREF, icon: Megaphone },
  {
    kind: "group",
    id: "penjualan",
    label: "Penjualan",
    icon: ShoppingBag,
    children: [{ label: "Pesanan", href: "/pesanan" }],
  },
  {
    kind: "group",
    id: "katalog",
    label: "Katalog & Stok",
    icon: Boxes,
    children: [
      { label: "Produk", href: "/produk" },
      { label: "Stok", href: "/stok" },
      { label: "Kategori", href: "/kategori" },
      { label: "Riwayat stok", href: "/riwayat-stok" },
    ],
  },
  {
    kind: "group",
    id: "pelanggan",
    label: "Pelanggan",
    icon: Users,
    children: [{ label: "Pelanggan", href: "/pelanggan" }],
  },
  {
    kind: "group",
    id: "pemasaran",
    label: "Pemasaran",
    icon: Megaphone,
    children: [{ label: "Voucher", href: "/voucher" }],
  },
  { label: "Add-ons", href: ADDONS_HREF, icon: Sparkles },
  {
    kind: "group",
    id: "pengaturan",
    label: "Pengaturan",
    icon: Settings,
    children: [
      { label: "Toko", href: "/pengaturan" },
      { label: "Paket", href: PLAN_HREF },
      { label: "Staf", href: "/pengaturan/staf" },
      { label: "Tampilan toko", href: STOREFRONT_HREF },
      { label: "Tagihan", href: "/pengaturan/tagihan" },
    ],
  },
  GUIDE_ITEM,
];

/** Mobile bottom-nav tabs: the pages a seller opens every day. */
export const BOTTOM_NAV_ITEMS: AppShellNavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Pesanan", href: "/pesanan", icon: ShoppingBag },
  { label: "Produk", href: "/produk", icon: Package },
  { label: "Pelanggan", href: "/pelanggan", icon: Users },
];

/**
 * The sidebar of an operator without a shop: the platform screens as plain entries with icons,
 * because a single group would only open a second column beside a nearly empty rail.
 */
export const OPERATOR_MENU_ITEMS: AppShellEntry[] = [...PLATFORM_ITEMS, GUIDE_ITEM];

/** Mobile bottom-nav tabs of an operator without a shop; the rest sits under Pengaturan. */
export const OPERATOR_BOTTOM_NAV_ITEMS: AppShellNavItem[] = [
  { label: "Dashboard", href: PLATFORM_HREF, icon: LayoutDashboard },
  { label: "Toko", href: PLATFORM_SHOPS_HREF, icon: Store },
  { label: "Tagihan", href: PLATFORM_BILLING_HREF, icon: ReceiptText },
  { label: "Add-ons", href: PLATFORM_ADDONS_HREF, icon: Sparkles },
];

import type { RoutePermissions } from "@mono/auth";

/**
 * Route → permissions required to reach it (OR: any one grants access).
 * Routes absent from this map (e.g. /dashboard) are open to every authenticated user.
 * Single source for the server-side route gate, menu visibility and the
 * post-login landing route. The strings are commerce-api's (`src/permissions.ts`).
 */
export const ROUTE_PERMISSIONS: RoutePermissions = {
  "/pesanan": ["shop.order:view"],
  "/analisis": ["shop.order:view"],
  "/iklan": ["shop.order:view"],
  "/produk": ["shop.product:manage"],
  "/kategori": ["shop.product:manage"],
  "/stok": ["shop.product:manage"],
  "/riwayat-stok": ["shop.product:manage"],
  "/pelanggan": ["shop.customer:view"],
  "/voucher": ["shop.voucher:manage"],
  "/pengaturan": ["shop.settings:manage"],
  "/pengaturan/toko": ["shop.settings:manage"],
  "/pengaturan/pembayaran": ["shop.settings:manage"],
  "/pengaturan/pengiriman": ["shop.settings:manage"],
  "/pengaturan/pemasaran": ["shop.settings:manage"],
  "/pengaturan/info-toko": ["shop.settings:manage"],
  "/tampilan-toko": ["shop.settings:manage"],
  "/pengaturan/tagihan": ["shop.billing:view"],
  "/pengaturan/paket": ["shop.settings:manage", "shop.order:view"],
  "/pengaturan/staf": ["shop.staff:manage"],
  "/platform": ["platform.shop:manage"],
  "/platform/dashboard": ["platform.shop:manage"],
  "/platform/toko": ["platform.shop:manage"],
  "/platform/tema": ["platform.shop:manage"],
  "/platform/tagihan": ["platform.billing:manage"],
  "/platform/add-ons": ["platform.addon:manage"],
  "/platform/paket": ["platform.plan:manage"],
  "/add-ons": ["shop.addon:manage"],
};

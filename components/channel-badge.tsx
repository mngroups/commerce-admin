import type { ChannelType } from "@mono/commerce";
import { StatusLabel } from "@mono/ui";

export const CHANNEL_LABEL: Record<ChannelType, string> = {
  own_store: "Toko sendiri",
  mall: "Mall",
  shopee: "Shopee",
  tiktok_tokopedia: "TikTok/Tokopedia",
  lazada: "Lazada",
  shopify: "Shopify",
  woocommerce: "WooCommerce",
  offline: "Offline",
  mall_local: "Mall lokal",
  wholesale: "Grosir",
};

/** Where an order or a stock movement came from. */
export function ChannelBadge({ type }: { type: ChannelType }) {
  return (
    <StatusLabel tone={type === "own_store" ? "info" : "default"}>
      {CHANNEL_LABEL[type]}
    </StatusLabel>
  );
}

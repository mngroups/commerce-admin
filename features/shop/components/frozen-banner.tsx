"use client";

import { useShopSettings } from "../hooks/use-shop-settings";
import { ProtectionNotice } from "./protection-notice";

/** On every screen while the shop's orders are frozen; silent otherwise (and while loading). */
export function FrozenBanner() {
  const { data } = useShopSettings();
  if (!data?.orders_frozen) return null;
  return (
    <div className="mb-4 md:mb-6">
      <ProtectionNotice settings={{ in_trial: false, orders_frozen: data.orders_frozen }} />
    </div>
  );
}

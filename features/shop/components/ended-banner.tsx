"use client";

import { InfoNote } from "@mono/ui";

import { useShopSettings } from "../hooks/use-shop-settings";

/** On every screen of a shop closed because its subscription ended; silent otherwise. */
export function EndedBanner() {
  const { data } = useShopSettings();
  if (data?.status !== "suspended" || data.suspended_reason !== "ended") return null;
  return (
    <div className="mb-4 md:mb-6">
      <InfoNote
        type="error"
        title="Langganan berakhir"
        description="Toko sudah ditutup. Data toko masih bisa dilihat dan diunduh, dan tagihan yang belum lunas masih bisa dibayar."
      />
    </div>
  );
}

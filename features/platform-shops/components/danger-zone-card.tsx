"use client";

import { Button } from "@mono/ui";
import { useState } from "react";

import { SettingsCard } from "@/features/shop/components/settings-card";

import type { PlatformShop } from "../schema";
import { DeleteShopModal } from "./delete-shop-modal";
import { ShopStatusModal } from "./shop-status-modal";

const HAS_TRANSACTIONS =
  "Toko ini sudah punya transaksi, jadi tidak bisa dihapus. Nonaktifkan saja.";

/** Closing, reopening and deleting a shop. The API refuses what must not happen. */
export function DangerZoneCard({ shop }: { shop: PlatformShop }) {
  const [target, setTarget] = useState<PlatformShop["status"]>("suspended");
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const ask = (status: PlatformShop["status"]) => {
    setTarget(status);
    setConfirming(true);
  };
  const open = shop.status === "active";

  return (
    <SettingsCard
      id="danger-zone-title"
      title="Zona berbahaya"
      description="Menutup toko, membukanya kembali, atau menghapusnya."
    >
      <div className="flex flex-col gap-2 md:flex-row md:flex-wrap">
        {open ? (
          <Button variant="outline" className="min-h-10" onClick={() => ask("suspended")}>
            Nonaktifkan toko
          </Button>
        ) : (
          <Button variant="outline" className="min-h-10" onClick={() => ask("active")}>
            Aktifkan kembali
          </Button>
        )}
        {!open && shop.suspended_reason === "overdue" && (
          <Button
            variant="outline"
            className="h-auto min-h-10 whitespace-normal"
            onClick={() => ask("suspended")}
          >
            Nonaktifkan (berhenti ditagih)
          </Button>
        )}
        <Button
          variant="destructive"
          className="min-h-10"
          disabled={shop.has_transactions}
          aria-describedby={shop.has_transactions ? "delete-shop-blocked" : undefined}
          onClick={() => setDeleting(true)}
        >
          Hapus toko
        </Button>
      </div>
      {shop.has_transactions && (
        <p id="delete-shop-blocked" className="mt-3 text-sm text-muted-foreground">
          {HAS_TRANSACTIONS}
        </p>
      )}
      <ShopStatusModal
        shopId={shop.id}
        target={target}
        open={confirming}
        onClose={() => setConfirming(false)}
      />
      <DeleteShopModal shop={shop} open={deleting} onClose={() => setDeleting(false)} />
    </SettingsCard>
  );
}

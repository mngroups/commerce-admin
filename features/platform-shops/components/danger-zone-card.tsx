"use client";

import { Button } from "@mono/ui";
import { useState } from "react";

import { SettingsCard } from "@/features/shop/components/settings-card";

import type { PlatformShop } from "../schema";
import { DeleteShopModal } from "./delete-shop-modal";
import { ShopStatusModal, type StatusChange } from "./shop-status-modal";

const HAS_TRANSACTIONS =
  "Toko ini sudah punya transaksi, jadi tidak bisa dihapus. Nonaktifkan saja.";
const IS_DEMO = "Toko etalase tidak bisa dihapus";

/** Why "Hapus toko" is off; null when the shop may be deleted. */
function deleteBlock(shop: PlatformShop): string | null {
  if (shop.is_demo) return IS_DEMO;
  return shop.has_transactions ? HAS_TRANSACTIONS : null;
}

/** Closing, reopening and deleting a shop. The API refuses what must not happen. */
export function DangerZoneCard({ shop }: { shop: PlatformShop }) {
  // Kept from the click: the dialog's words must not change as it closes on the new status.
  const [change, setChange] = useState<StatusChange>("suspended");
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const ask = (next: StatusChange) => {
    setChange(next);
    setConfirming(true);
  };
  const open = shop.status === "active";
  // Only a new subscription opens a shop whose subscription ended: no reopen button.
  const ended = !open && shop.suspended_reason === "ended";
  const blocked = deleteBlock(shop);

  return (
    <SettingsCard
      id="danger-zone-title"
      title="Zona berbahaya"
      description="Menutup toko, membukanya kembali, atau menghapusnya."
    >
      <div className="flex flex-col gap-2 md:flex-row md:flex-wrap">
        {open && (
          <Button variant="outline" className="min-h-10" onClick={() => ask("suspended")}>
            Nonaktifkan toko
          </Button>
        )}
        {!open && !ended && (
          <Button
            variant="outline"
            className="min-h-10"
            onClick={() => ask(shop.suspended_reason === "overdue" ? "overdue" : "active")}
          >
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
          disabled={blocked !== null}
          aria-describedby={blocked ? "delete-shop-blocked" : undefined}
          onClick={() => setDeleting(true)}
        >
          Hapus toko
        </Button>
      </div>
      {ended && (
        <p className="mt-3 text-sm text-muted-foreground">
          Mulai langganan baru untuk membuka toko ini.
        </p>
      )}
      {blocked && (
        <p id="delete-shop-blocked" className="mt-3 text-sm text-muted-foreground">
          {blocked}
        </p>
      )}
      <ShopStatusModal
        shop={shop}
        change={change}
        open={confirming}
        onClose={() => setConfirming(false)}
      />
      <DeleteShopModal shop={shop} open={deleting} onClose={() => setDeleting(false)} />
    </SettingsCard>
  );
}

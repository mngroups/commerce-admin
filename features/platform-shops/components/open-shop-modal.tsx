"use client";

import { Checkbox, DynamicModal, InfoNote, Label } from "@mono/ui";
import { useEffect, useState } from "react";

import { toast } from "@/lib/toast";

import { useOpenShop } from "../hooks/use-platform-shop";
import type { PlatformShop } from "../schema";
import type { Subscription } from "../subscription-schema";
import { MutationError } from "./mutation-error";

/** Why the API would refuse to open this shop at all, in its own words. */
const blocked = (shop: PlatformShop) => {
  if (shop.status !== "active") return "Toko sedang ditutup. Buka kembali dulu.";
  if (shop.is_sandbox) return "Matikan Mode uji dulu";
  return null;
};

/** "Buka toko": ends the preparation and starts the free month; unpaid setup needs a tick. */
export function OpenShopModal({
  shop,
  sub,
  open,
  onClose,
}: {
  shop: PlatformShop;
  sub: Subscription;
  open: boolean;
  onClose: () => void;
}) {
  const openShop = useOpenShop(shop.id);
  const [accepted, setAccepted] = useState(false);
  const { reset } = openShop;
  useEffect(() => {
    if (!open) return;
    setAccepted(false);
    reset();
  }, [open, reset]);

  const stop = blocked(shop);
  const unpaid = sub.setup_state !== "paid" && sub.setup_state !== "waived";
  return (
    <DynamicModal
      open={open}
      onOpenChange={(next) => !next && !openShop.isPending && onClose()}
      title="Buka toko"
      description={
        <span className="wrap-anywhere">{`Toko “${shop.name}” mulai berjalan. Gratis 1 bulan dihitung sejak hari ini.`}</span>
      }
      confirmLabel="Buka toko"
      cancelLabel="Batal"
      onConfirm={() =>
        openShop.mutate(unpaid ? { accept_unpaid: true } : {}, {
          onSuccess: () => {
            toast.success("Toko dibuka. Gratis 1 bulan dimulai.");
            onClose();
          },
        })
      }
      confirmDisabled={Boolean(stop) || (unpaid && !accepted)}
      loading={openShop.isPending}
    >
      <div className="space-y-3">
        {stop ? (
          <InfoNote type="warning" description={stop} />
        ) : (
          unpaid && (
            <div className="flex items-center gap-2">
              <Checkbox
                id="open-unpaid"
                checked={accepted}
                onCheckedChange={(on) => setAccepted(on === true)}
              />
              <Label htmlFor="open-unpaid" className="flex min-h-10 items-center">
                Buka walau setup belum lunas
              </Label>
            </div>
          )
        )}
        <MutationError error={openShop.error} />
      </div>
    </DynamicModal>
  );
}

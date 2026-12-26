"use client";

import { Checkbox, DynamicModal, InfoNote, Label } from "@mono/ui";
import { getErrorMessage } from "@mono/utils";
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
  requested,
  onClose,
}: {
  shop: PlatformShop;
  sub: Subscription | null;
  /** The URL asks for this dialog; it shows only while the shop is in setup. */
  requested: boolean;
  onClose: () => void;
}) {
  const openShop = useOpenShop(shop.id);
  const [accepted, setAccepted] = useState(false);
  const { reset, error } = openShop;
  const preparing = sub?.status === "setup";
  const open = requested && preparing;
  useEffect(() => {
    if (!open) return;
    setAccepted(false);
    reset();
  }, [open, reset]);
  // Refused, and the shop read again is no longer in setup (someone else opened or cancelled it):
  // the dialog is gone, so the reason moves to a toast and the URL stops asking for the dialog.
  useEffect(() => {
    if (!requested || preparing || !error) return;
    toast.error(getErrorMessage(error));
    reset();
    onClose();
  }, [requested, preparing, error, reset, onClose]);

  const stop = blocked(shop);
  const unpaid = sub?.setup_state !== "paid" && sub?.setup_state !== "waived";
  // Not said twice when the shop read again now shows the same reason.
  const refusal = error && getErrorMessage(error) !== stop ? error : null;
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
        <MutationError error={refusal} />
      </div>
    </DynamicModal>
  );
}

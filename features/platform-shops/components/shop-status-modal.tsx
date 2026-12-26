"use client";

import { DynamicModal } from "@mono/ui";
import { useEffect } from "react";

import { useSetPlatformShopStatus } from "../hooks/use-platform-shop";
import type { PlatformShop } from "../schema";
import { MutationError } from "./mutation-error";

const COPY = {
  suspended: {
    title: "Nonaktifkan toko?",
    confirmLabel: "Nonaktifkan",
    description: (shop: string) =>
      `Etalase ${shop} langsung tidak bisa dibuka pembeli. MN berhenti menagih mulai hari ini; hari yang sudah berjalan tetap ditagih. Penjual masih bisa masuk dan melihat riwayat. Pembeli yang pesanannya masih berjalan juga tidak bisa membuka halaman pesanannya.`,
  },
  active: {
    title: "Aktifkan kembali toko?",
    confirmLabel: "Aktifkan",
    description: (shop: string) =>
      `Etalase ${shop} bisa dibuka lagi dan tagihan berjalan lagi mulai hari ini.`,
  },
  /** Closed for not paying: billing never stopped, and the debt and `past_due` stay. */
  overdue: {
    title: "Aktifkan kembali toko?",
    confirmLabel: "Aktifkan",
    description: (shop: string) =>
      `Etalase ${shop} bisa dibuka pembeli lagi. Tagihan yang belum dibayar tetap berlaku, dan toko belum tampil di mall selama langganannya masih menunggak.`,
  },
};

export type StatusChange = keyof typeof COPY;

/** Confirms closing the shop, or opening it again. */
export function ShopStatusModal({
  shop,
  change,
  open,
  onClose,
}: {
  shop: PlatformShop;
  change: StatusChange;
  open: boolean;
  onClose: () => void;
}) {
  const set = useSetPlatformShopStatus(shop.id);
  const { reset } = set;
  useEffect(() => {
    if (open) reset();
  }, [open, reset]);

  const { title, confirmLabel, description } = COPY[change];
  const target = change === "suspended" ? "suspended" : "active";
  return (
    <DynamicModal
      open={open}
      onOpenChange={() => !set.isPending && onClose()}
      title={title}
      description={<span className="wrap-anywhere">{description(`toko “${shop.name}”`)}</span>}
      confirmLabel={confirmLabel}
      cancelLabel="Batal"
      variant={target === "suspended" ? "danger" : "default"}
      onConfirm={() => set.mutate(target, { onSuccess: onClose })}
      loading={set.isPending}
    >
      {set.error && <MutationError error={set.error} />}
    </DynamicModal>
  );
}

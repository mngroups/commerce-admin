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
    description:
      "Etalase toko langsung tidak bisa dibuka pembeli. MN berhenti menagih mulai hari ini; hari yang sudah berjalan tetap ditagih. Penjual masih bisa masuk dan melihat riwayat.",
  },
  active: {
    title: "Aktifkan kembali toko?",
    confirmLabel: "Aktifkan",
    description: "Etalase toko bisa dibuka lagi dan tagihan berjalan lagi mulai hari ini.",
  },
};

/** Confirms closing the shop, or opening it again: `target` is the status asked for. */
export function ShopStatusModal({
  shopId,
  target,
  open,
  onClose,
}: {
  shopId: string;
  target: PlatformShop["status"];
  open: boolean;
  onClose: () => void;
}) {
  const set = useSetPlatformShopStatus(shopId);
  const { reset } = set;
  useEffect(() => {
    if (open) reset();
  }, [open, reset]);

  const { title, confirmLabel, description } = COPY[target];
  return (
    <DynamicModal
      open={open}
      onOpenChange={() => !set.isPending && onClose()}
      title={title}
      description={description}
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

"use client";

import { DynamicModal, Input, Label } from "@mono/ui";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";

import { useDeletePlatformShop } from "../hooks/use-platform-shop";
import type { PlatformShop } from "../schema";
import { MutationError } from "./mutation-error";

/** Deleting a shop for good, confirmed by typing its slug. */
export function DeleteShopModal({
  shop,
  open,
  onClose,
}: {
  shop: PlatformShop;
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const remove = useDeletePlatformShop(shop.id);
  const [typed, setTyped] = useState("");
  const { reset } = remove;
  useEffect(() => {
    if (!open) return;
    setTyped("");
    reset();
  }, [open, reset]);

  // Deleted: stays busy while the list page loads.
  const busy = remove.isPending || remove.isSuccess;
  const confirmed = typed === shop.slug;
  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (!confirmed || busy) return;
    remove.mutate(typed, { onSuccess: () => router.push("/platform/toko") });
  };

  return (
    <DynamicModal
      open={open}
      onOpenChange={() => !busy && onClose()}
      title="Hapus toko?"
      confirmLabel="Hapus toko"
      cancelLabel="Batal"
      variant="danger"
      onConfirm={submit}
      confirmDisabled={!confirmed}
      loading={busy}
    >
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm">
          Produk, stok, kategori, saluran penjualan, langganan, tampilan toko, dan akses staf toko
          ini akan dihapus permanen.
        </p>
        <p className="text-sm text-muted-foreground">
          Orang yang hanya punya akses ke toko ini kehilangan akses Omza.
        </p>
        <div className="space-y-2">
          <Label htmlFor="delete-shop-slug" className="block leading-snug wrap-anywhere">
            {`Ketik ${shop.slug} untuk mengonfirmasi`}
          </Label>
          <Input
            id="delete-shop-slug"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
          />
        </div>
        <MutationError error={remove.error} />
      </form>
    </DynamicModal>
  );
}

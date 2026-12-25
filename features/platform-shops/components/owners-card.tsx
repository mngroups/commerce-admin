"use client";

import { useModalParam } from "@mono/hooks/next";
import { Button, DynamicModal, Skeleton, StatusLabel } from "@mono/ui";
import { type ReactNode, useState } from "react";

import { SettingsCard } from "@/features/shop/components/settings-card";

import { useRemoveShopOwner, useShopOwners } from "../hooks/use-shop-owners";
import type { Owner } from "../owner-schema";
import { AddOwnerModal } from "./add-owner-modal";

const MODES = ["owner"] as const;

function OwnerRow({ owner, onRemove }: { owner: Owner; onRemove: () => void }) {
  return (
    <li className="flex min-w-0 flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0 space-y-1">
        <p className="text-sm font-medium break-words">{owner.name}</p>
        <p className="text-sm break-all text-muted-foreground">{owner.email}</p>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <StatusLabel tone={owner.active ? "success" : undefined}>
            {owner.active ? "Aktif" : "Nonaktif"}
          </StatusLabel>
          <span>{`${owner.shop_count} toko`}</span>
        </div>
      </div>
      <Button variant="outline" className="min-h-10" onClick={onRemove}>
        Cabut
      </Button>
    </li>
  );
}

/** The operator's view of who owns this shop: add one, or take the shop away from one. */
export function OwnersCard({ shopId }: { shopId: string }) {
  const { data, isLoading, isError: failed } = useShopOwners(shopId);
  // A failed background reload keeps what is on screen.
  const isError = failed && data === undefined;
  const remove = useRemoveShopOwner(shopId);
  const { modal, openModal, closeModal } = useModalParam(MODES);
  const [removing, setRemoving] = useState<Owner | null>(null);

  let body: ReactNode;
  if (isLoading) body = <Skeleton className="h-24 rounded-xl" />;
  else if (isError) body = <p className="text-sm text-destructive">Gagal memuat pemilik</p>;
  else if (!data?.items.length)
    body = <p className="text-sm text-muted-foreground">Toko ini belum punya pemilik</p>;
  else
    body = (
      <ul className="divide-y">
        {data.items.map((owner) => (
          <OwnerRow key={owner.user_id} owner={owner} onRemove={() => setRemoving(owner)} />
        ))}
      </ul>
    );

  return (
    <SettingsCard id="shop-owners" title="Pemilik">
      <div className="space-y-4">
        {body}
        {!isLoading && !isError && (
          <Button className="min-h-10" onClick={() => openModal("owner")}>
            Tambah pemilik
          </Button>
        )}
      </div>
      <AddOwnerModal shopId={shopId} open={modal?.mode === "owner"} onClose={closeModal} />
      <DynamicModal
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={`Cabut akses ${removing?.name ?? ""} ke toko ini?`}
        description="Kalau ini toko terakhirnya, ia juga dikeluarkan dari organisasi. Akun loginnya tetap ada."
        confirmLabel="Cabut"
        cancelLabel="Batal"
        variant="danger"
        loading={remove.isPending}
        onConfirm={() => {
          if (removing) remove.mutate(removing.user_id, { onSuccess: () => setRemoving(null) });
        }}
      />
    </SettingsCard>
  );
}

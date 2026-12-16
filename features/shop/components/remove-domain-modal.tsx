"use client";

import { DynamicModal } from "@mono/ui";

import { toast } from "@/lib/toast";

import { useUpdateShopSettings } from "../hooks/use-shop-settings";

/** Takes the shop's own domain away: the only domain change left on a plan without one. */
export function RemoveDomainModal({
  domain,
  onClose,
  onRemoved,
}: {
  domain: string | null;
  onClose: () => void;
  onRemoved: () => void;
}) {
  const save = useUpdateShopSettings();
  const confirm = () =>
    save.mutate(
      { domain: null },
      {
        onSuccess: () => {
          toast.success("Domain dihapus");
          onRemoved();
          onClose();
        },
      }
    );
  return (
    <DynamicModal
      open={domain !== null}
      onOpenChange={onClose}
      title="Hapus domain?"
      description={
        domain
          ? `Hapus ${domain}? Toko kembali memakai alamat Omza. Domain tidak bisa dipasang lagi di paket ini.`
          : undefined
      }
      confirmLabel="Hapus domain"
      cancelLabel="Batal"
      variant="danger"
      onConfirm={confirm}
      loading={save.isPending}
    />
  );
}

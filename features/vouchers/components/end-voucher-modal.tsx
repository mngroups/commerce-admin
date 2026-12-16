"use client";

import { DynamicModal } from "@mono/ui";

import { toast } from "@/lib/toast";

import { useUpdateVoucher } from "../hooks/use-vouchers";
import type { Voucher } from "../schema";

/** Ends a voucher early: the only change left on a plan without vouchers, and not undoable there. */
export function EndVoucherModal({
  voucher,
  onClose,
}: {
  voucher: Voucher | null;
  onClose: () => void;
}) {
  const update = useUpdateVoucher();
  const confirm = () => {
    if (!voucher) return;
    update.mutate(
      { id: voucher.id, body: { active: false } },
      {
        onSuccess: () => {
          toast.success("Voucher diakhiri");
          onClose();
        },
      }
    );
  };
  return (
    <DynamicModal
      open={voucher !== null}
      onOpenChange={onClose}
      title="Akhiri voucher?"
      description={
        voucher
          ? `Akhiri voucher ${voucher.code}? Pembeli tidak bisa memakainya lagi. Voucher tidak bisa diaktifkan kembali di paket ini.`
          : undefined
      }
      confirmLabel="Akhiri voucher"
      cancelLabel="Batal"
      variant="danger"
      onConfirm={confirm}
      loading={update.isPending}
    />
  );
}

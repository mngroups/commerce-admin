"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { DynamicModal, FloatingTextarea, Form, Label, Switch } from "@mono/ui";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { toast } from "@/lib/toast";

import type { useOrderAction } from "../hooks/use-orders";
import type { Order } from "../schema";

export const cancelSchema = z.object({
  reason: z.string().trim().min(1, "Tulis alasan pembatalan").max(500, "Maksimal 500 karakter"),
  refunded: z.boolean(),
});
type Values = z.input<typeof cancelSchema>;

const EMPTY: Values = { reason: "", refunded: false };

/** The refund question only makes sense once the buyer has paid; a COD buyer has not. */
const isPaid = (order: Order) =>
  order.payment.method !== "cod" && (order.status === "paid" || order.status === "processing");

/** A protected order paid through the shop's gateway: Omza refunds the buyer there by itself. */
const isAutoRefunded = (order: Order) =>
  order.buyer_protected &&
  (order.payment.method === "midtrans" || order.payment.method === "xendit");

export function CancelOrderModal({
  order,
  open,
  onClose,
  action,
}: {
  order: Order;
  open: boolean;
  onClose: () => void;
  action: ReturnType<typeof useOrderAction>;
}) {
  const paid = isPaid(order);
  const autoRefund = paid && isAutoRefunded(order);
  // Rejecting a COD order the shop never accepted.
  const rejecting = order.status === "awaiting_confirmation";
  const form = useForm<Values>({
    resolver: zodResolver(cancelSchema),
    mode: "onChange",
    defaultValues: EMPTY,
  });

  useEffect(() => {
    if (open) form.reset(EMPTY);
  }, [open, form]);

  const submit = form.handleSubmit((values) => {
    const { reason, refunded } = cancelSchema.parse(values);
    action.mutate(
      { id: order.id, kind: "cancel", body: { reason, refunded: paid && !autoRefund && refunded } },
      {
        onSuccess: () => {
          toast.success(rejecting ? "Pesanan ditolak" : "Pesanan dibatalkan");
          onClose();
        },
      }
    );
  });

  return (
    <DynamicModal
      open={open}
      onOpenChange={onClose}
      title={rejecting ? "Tolak pesanan?" : "Batalkan pesanan?"}
      description={[
        order.courier?.status === "pending" && "Kurir ikut dibatalkan.",
        autoRefund
          ? "Stok kembali tersedia. Omza mencoba mengembalikan dana ke pembeli lewat payment gateway toko. Jangan kembalikan sendiri dulu. Kalau tidak bisa otomatis, halaman pesanan akan memberi tahu langkah Anda."
          : paid
            ? "Stok kembali tersedia. Kembalikan dana pembeli lewat rekening Anda."
            : "Stok yang dipesan kembali tersedia.",
        rejecting && "Pembeli diberi tahu lewat email.",
      ]
        .filter(Boolean)
        .join(" ")}
      confirmLabel={rejecting ? "Tolak pesanan" : "Batalkan pesanan"}
      cancelLabel="Batal"
      variant="danger"
      onConfirm={submit}
      confirmDisabled={!form.formState.isValid}
      loading={action.isPending}
    >
      <Form {...form}>
        <form onSubmit={submit} className="space-y-4">
          <FloatingTextarea control={form.control} name="reason" label="Alasan" maxChars={500} />
          {paid && !autoRefund && (
            <Controller
              control={form.control}
              name="refunded"
              render={({ field }) => (
                <div className="flex items-center gap-2">
                  <Switch
                    id="cancel-refunded"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                  <Label htmlFor="cancel-refunded">Dana sudah dikembalikan ke pembeli</Label>
                </div>
              )}
            />
          )}
        </form>
      </Form>
    </DynamicModal>
  );
}

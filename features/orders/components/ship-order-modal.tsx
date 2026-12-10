"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { DynamicModal, FloatingInput, Form } from "@mono/ui";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { toast } from "@/lib/toast";

import type { useOrderAction } from "../hooks/use-orders";
import type { Order } from "../schema";

export const shipSchema = z.object({
  courier: z.string().trim().max(60, "Maksimal 60 karakter"),
  tracking_number: z
    .string()
    .trim()
    .min(1, "Nomor resi wajib diisi")
    .max(64, "Maksimal 64 karakter"),
});
type Values = z.input<typeof shipSchema>;

export function ShipOrderModal({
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
  const defaults: Values = { courier: order.shipment.courier, tracking_number: "" };
  const form = useForm<Values>({
    resolver: zodResolver(shipSchema),
    mode: "onChange",
    defaultValues: defaults,
  });

  useEffect(() => {
    if (open) form.reset({ courier: order.shipment.courier, tracking_number: "" });
  }, [open, order.shipment.courier, form]);

  const submit = form.handleSubmit((values) => {
    const { courier, tracking_number } = shipSchema.parse(values);
    action.mutate(
      { id: order.id, kind: "ship", body: { ...(courier && { courier }), tracking_number } },
      {
        onSuccess: () => {
          toast.success("Pesanan dikirim");
          onClose();
        },
      }
    );
  });

  return (
    <DynamicModal
      open={open}
      onOpenChange={onClose}
      title="Kirim pesanan"
      description={order.number}
      confirmLabel="Kirim"
      cancelLabel="Batal"
      onConfirm={submit}
      confirmDisabled={!form.formState.isValid}
      loading={action.isPending}
    >
      <Form {...form}>
        <form onSubmit={submit} className="space-y-4">
          <FloatingInput control={form.control} name="courier" label="Kurir" />
          <FloatingInput control={form.control} name="tracking_number" label="Nomor resi" />
        </form>
      </Form>
    </DynamicModal>
  );
}

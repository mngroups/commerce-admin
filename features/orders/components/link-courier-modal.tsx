"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { DynamicModal, FloatingInput, Form } from "@mono/ui";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { toast } from "@/lib/toast";

import type { useOrderAction } from "../hooks/use-orders";
import type { Order } from "../schema";

const schema = z.object({
  external_id: z.string().trim().min(1, "Wajib diisi").max(80, "Maksimal 80 karakter"),
});
type Values = z.infer<typeof schema>;
const EMPTY: Values = { external_id: "" };

/** Names the Biteship order of a courier that was booked although its answer got lost. */
export function LinkCourierModal({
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
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    mode: "onChange",
    defaultValues: EMPTY,
  });
  useEffect(() => {
    if (open) form.reset(EMPTY);
  }, [open, form]);

  const submit = form.handleSubmit(({ external_id }) =>
    action.mutate(
      { id: order.id, kind: "link_courier", externalId: external_id },
      {
        onSuccess: () => {
          toast.success("Kurir ditemukan");
          onClose();
        },
      }
    )
  );

  return (
    <DynamicModal
      open={open}
      onOpenChange={onClose}
      title="Isi nomor pesanan Biteship"
      description="Buka pesanan ini di dasbor Biteship dan salin nomor pesanannya, bukan nomor resi."
      confirmLabel="Hubungkan"
      cancelLabel="Batal"
      onConfirm={submit}
      confirmDisabled={!form.formState.isValid}
      loading={action.isPending}
    >
      <Form {...form}>
        <form onSubmit={submit}>
          <FloatingInput
            control={form.control}
            name="external_id"
            label="Nomor pesanan Biteship"
            autoComplete="off"
          />
        </form>
      </Form>
    </DynamicModal>
  );
}

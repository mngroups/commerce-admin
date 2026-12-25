"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useFormDraft } from "@mono/hooks/form-draft";
import { Button, DynamicModal, FloatingInput, Form } from "@mono/ui";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { TemporaryPassword } from "@/features/staff/components/temporary-password";
import { toast } from "@/lib/toast";

import { useAddShopOwner } from "../hooks/use-shop-owners";
import { type AddOwnerBody, addOwnerFormSchema } from "../owner-schema";

const EMPTY: AddOwnerBody = { email: "", name: "" };

export function AddOwnerModal({
  shopId,
  open,
  onClose,
}: {
  shopId: string;
  open: boolean;
  onClose: () => void;
}) {
  const [created, setCreated] = useState<{ name: string; password: string } | null>(null);
  const add = useAddShopOwner(shopId, ({ name, password }) => {
    if (password) return setCreated({ name, password });
    toast.success("Pemilik ditambahkan");
    close();
  });
  const form = useForm<AddOwnerBody>({
    resolver: zodResolver(addOwnerFormSchema),
    mode: "onChange",
    defaultValues: EMPTY,
  });

  // On open and on close, however it closed: a password never outlives the modal.
  useEffect(() => {
    setCreated(null);
    if (open) form.reset(EMPTY);
  }, [open, form]);
  const { clearDraft } = useFormDraft(form, {
    key: open && !created ? `platform-shop:owner:${shopId}` : null,
    clearOnUrlClose: true,
  });

  const close = () => {
    clearDraft();
    setCreated(null);
    onClose();
  };

  const submit = form.handleSubmit((body) => add.mutate(body));

  const { isValid, isDirty } = form.formState;
  if (created) {
    return (
      <DynamicModal
        open={open}
        onOpenChange={close}
        title="Pemilik ditambahkan"
        footer={
          <Button className="min-h-10 w-full md:w-auto" onClick={close}>
            Selesai
          </Button>
        }
      >
        <TemporaryPassword name={created.name} password={created.password} />
      </DynamicModal>
    );
  }
  return (
    <DynamicModal
      open={open}
      // Closing mid-save would lose the one-time password that comes back.
      onOpenChange={() => !add.isPending && close()}
      title="Tambah pemilik"
      confirmLabel="Simpan"
      cancelLabel="Batal"
      onConfirm={submit}
      confirmDisabled={!isValid || !isDirty}
      loading={add.isPending}
    >
      <Form {...form}>
        <form onSubmit={submit} className="space-y-4">
          <p className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-sm text-amber-800 dark:text-amber-200">
            Kalau orang ini sudah punya akses semua toko, aksesnya akan dibatasi ke toko ini saja.
          </p>
          <FloatingInput
            control={form.control}
            name="email"
            label="Email"
            inputMode="email"
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
          />
          <FloatingInput control={form.control} name="name" label="Nama" autoComplete="off" />
        </form>
      </Form>
    </DynamicModal>
  );
}

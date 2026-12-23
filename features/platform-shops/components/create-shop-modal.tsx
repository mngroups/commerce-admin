"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useFormDraft } from "@mono/hooks/form-draft";
import { Button, DynamicModal, FloatingInput, Form } from "@mono/ui";
import { useEffect, useState } from "react";
import { type UseFormReturn, useForm } from "react-hook-form";

import { TemporaryPassword } from "@/features/staff/components/temporary-password";
import { toast } from "@/lib/toast";

import { type CreatedInfo, useCreatePlatformShop } from "../hooks/use-platform-shops";
import { type CreateShopBody, type CreateShopFormInput, createShopFormSchema } from "../schema";

const EMPTY: CreateShopFormInput = {
  org_id: "",
  slug: "",
  name: "",
  domain: "",
  owner_email: "",
  owner_name: "",
};

export function CreateShopModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [owner, setOwner] = useState<{ name: string; password: string } | null>(null);
  const create = useCreatePlatformShop(
    ({ ownerName, password }: CreatedInfo) => {
      if (ownerName && password) return setOwner({ name: ownerName, password });
      toast.success("Toko dibuat");
      close();
    },
    () => close()
  );
  const form = useForm<CreateShopFormInput, unknown, CreateShopBody>({
    resolver: zodResolver(createShopFormSchema),
    mode: "onChange",
    defaultValues: EMPTY,
  });
  const plain = form as unknown as UseFormReturn<CreateShopFormInput>;

  // On open and on close, however it closed: a password never outlives the modal.
  useEffect(() => {
    setOwner(null);
    if (open) form.reset(EMPTY);
  }, [open, form]);
  // The name's rule depends on the email: show it as soon as an email is typed.
  const ownerEmail = form.watch("owner_email");
  useEffect(() => {
    if (ownerEmail) void form.trigger("owner_name");
  }, [ownerEmail, form]);
  const { clearDraft } = useFormDraft(plain, {
    key: open && !owner ? "platform-shop:create" : null,
    clearOnUrlClose: true,
  });

  const close = () => {
    clearDraft();
    setOwner(null);
    onClose();
  };

  const submit = form.handleSubmit((body) => create.mutate(body));

  const { isValid, isDirty } = form.formState;
  if (owner) {
    return (
      <DynamicModal
        open={open}
        onOpenChange={close}
        title="Toko dibuat"
        footer={
          <Button className="min-h-10 w-full md:w-auto" onClick={close}>
            Selesai
          </Button>
        }
      >
        <TemporaryPassword name={owner.name} password={owner.password} />
      </DynamicModal>
    );
  }
  return (
    <DynamicModal
      open={open}
      onOpenChange={close}
      title="Toko baru"
      description="Satu organisasi boleh punya beberapa toko. Tempel ID organisasi yang sudah ada di Monexa Auth."
      confirmLabel="Simpan"
      cancelLabel="Batal"
      onConfirm={submit}
      confirmDisabled={!isValid || !isDirty}
      loading={create.isPending}
    >
      <Form {...plain}>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1">
            <FloatingInput
              control={plain.control}
              name="org_id"
              label="ID organisasi"
              spellCheck={false}
            />
            <p className="text-xs text-muted-foreground">ID organisasi dari Monexa Auth</p>
          </div>
          <FloatingInput
            control={plain.control}
            name="slug"
            label="Slug"
            autoCapitalize="none"
            spellCheck={false}
          />
          <FloatingInput control={plain.control} name="name" label="Nama toko" />
          <FloatingInput
            control={plain.control}
            name="domain"
            label="Domain (opsional)"
            autoCapitalize="none"
            spellCheck={false}
          />
          <div className="space-y-1">
            <FloatingInput
              control={plain.control}
              name="owner_email"
              label="Email pemilik (opsional)"
              inputMode="email"
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
            />
            <p className="text-xs text-muted-foreground">
              Pemilik klien masuk dan hanya bisa mengelola toko ini.
            </p>
          </div>
          <FloatingInput
            control={plain.control}
            name="owner_name"
            label="Nama pemilik"
            autoComplete="off"
          />
        </form>
      </Form>
    </DynamicModal>
  );
}

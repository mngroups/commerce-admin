"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useFormDraft } from "@mono/hooks/form-draft";
import { DynamicModal, FloatingInput, Form } from "@mono/ui";
import { useEffect } from "react";
import { type UseFormReturn, useForm } from "react-hook-form";

import { toast } from "@/lib/toast";

import { useCreatePlatformShop } from "../hooks/use-platform-shops";
import { type CreateShopBody, type CreateShopFormInput, createShopFormSchema } from "../schema";

const EMPTY: CreateShopFormInput = { id: "", slug: "", name: "", domain: "" };

export function CreateShopModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const create = useCreatePlatformShop();
  const form = useForm<CreateShopFormInput, unknown, CreateShopBody>({
    resolver: zodResolver(createShopFormSchema),
    mode: "onChange",
    defaultValues: EMPTY,
  });
  const plain = form as unknown as UseFormReturn<CreateShopFormInput>;

  useEffect(() => {
    if (open) form.reset(EMPTY);
  }, [open, form]);
  const { clearDraft } = useFormDraft(plain, {
    key: open ? "platform-shop:create" : null,
    clearOnUrlClose: true,
  });

  const close = () => {
    clearDraft();
    onClose();
  };

  const submit = form.handleSubmit((body) =>
    create.mutate(body, {
      onSuccess: () => {
        toast.success("Toko dibuat");
        close();
      },
    })
  );

  const { isValid, isDirty } = form.formState;
  return (
    <DynamicModal
      open={open}
      onOpenChange={close}
      title="Toko baru"
      description="Buat organisasinya dulu di Monexa Auth, lalu tempel ID-nya di sini."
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
              name="id"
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
        </form>
      </Form>
    </DynamicModal>
  );
}

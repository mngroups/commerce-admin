"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useFormDraft } from "@mono/hooks/form-draft";
import { Button, DynamicModal, FloatingInput, Form } from "@mono/ui";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";

import { useAddStaff } from "../hooks/use-staff";
import { type AddedStaff, type AddStaffValues, addStaffFormSchema } from "../schema";
import { RolePicker } from "./role-picker";
import { TemporaryPassword } from "./temporary-password";

const EMPTY: AddStaffValues = { email: "", name: "", role_ids: [] };

/** Adds a person, then shows how they sign in. The password lives only in this state. */
export function AddStaffModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [added, setAdded] = useState<AddedStaff | null>(null);
  const add = useAddStaff(setAdded);
  const form = useForm<AddStaffValues>({
    resolver: zodResolver(addStaffFormSchema),
    mode: "onChange",
    defaultValues: EMPTY,
  });

  // On open and on close, however it closed (Back included): a password never outlives the modal.
  useEffect(() => {
    setAdded(null);
    if (open) form.reset(EMPTY);
  }, [open, form]);

  // Called after the reset above, so a restored draft wins over the empty form.
  const { clearDraft } = useFormDraft(form, {
    key: open && !added ? "staff:create" : null,
    clearOnUrlClose: true,
  });

  const close = () => {
    clearDraft();
    setAdded(null);
    onClose();
  };
  const submit = form.handleSubmit((values) => add.mutate(values, { onSuccess: clearDraft }));

  if (added) {
    return (
      <DynamicModal
        open={open}
        onOpenChange={close}
        title="Staf ditambahkan"
        footer={
          <Button className="min-h-10 w-full md:w-auto" onClick={close}>
            Selesai
          </Button>
        }
      >
        {added.password ? (
          <TemporaryPassword name={added.name} password={added.password} />
        ) : (
          <p className="text-sm">
            Staf ditambahkan. Mereka masuk dengan password akun yang sudah ada.
          </p>
        )}
      </DynamicModal>
    );
  }
  return (
    <DynamicModal
      open={open}
      onOpenChange={close}
      title="Tambah staf"
      confirmLabel="Tambah"
      cancelLabel="Batal"
      onConfirm={submit}
      confirmDisabled={!form.formState.isValid}
      loading={add.isPending}
    >
      <Form {...form}>
        <form onSubmit={submit} className="space-y-4">
          <FloatingInput
            control={form.control}
            name="email"
            label="Email"
            inputMode="email"
            autoCapitalize="none"
            autoComplete="off"
          />
          <FloatingInput control={form.control} name="name" label="Nama" autoComplete="off" />
          <Controller
            control={form.control}
            name="role_ids"
            render={({ field }) => <RolePicker value={field.value} onChange={field.onChange} />}
          />
        </form>
      </Form>
    </DynamicModal>
  );
}

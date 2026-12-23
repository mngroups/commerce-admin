"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { DynamicModal, FloatingTextarea, Form } from "@mono/ui";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { NOTE_MAX } from "../protection-schema";

const schema = z.object({
  note: z
    .string()
    .trim()
    .min(1, "Catatan wajib diisi")
    .max(NOTE_MAX, `Maksimal ${NOTE_MAX} karakter`),
});
type Values = z.infer<typeof schema>;

/** An operator step that needs a note before it is saved: protection actions and settling a refund. */
export function ProtectionActionModal({
  open,
  onClose,
  title,
  description,
  saving,
  danger,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  saving: boolean;
  danger?: boolean;
  onSave: (note: string) => void;
}) {
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    mode: "onChange",
    defaultValues: { note: "" },
  });
  useEffect(() => {
    if (open) form.reset({ note: "" });
  }, [open, form]);

  const submit = form.handleSubmit(({ note }) => onSave(note));
  return (
    <DynamicModal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={title}
      description={description}
      confirmLabel="Simpan"
      cancelLabel="Batal"
      variant={danger ? "danger" : "default"}
      onConfirm={submit}
      confirmDisabled={!form.formState.isValid}
      loading={saving}
    >
      <Form {...form}>
        <form onSubmit={submit}>
          <FloatingTextarea
            control={form.control}
            name="note"
            label="Catatan"
            maxChars={NOTE_MAX}
          />
        </form>
      </Form>
    </DynamicModal>
  );
}

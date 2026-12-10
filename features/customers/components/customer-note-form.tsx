"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, FloatingTextarea, Form } from "@mono/ui";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { toast } from "@/lib/toast";

import { useUpdateCustomerNote } from "../hooks/use-customers";
import { NOTE_MAX } from "../schema";

const noteSchema = z.object({ note: z.string().max(NOTE_MAX, `Maksimal ${NOTE_MAX} karakter`) });
type Values = z.infer<typeof noteSchema>;

/** The seller's private note about this buyer. */
export function CustomerNoteForm({ buyerId, note }: { buyerId: string; note: string }) {
  const save = useUpdateCustomerNote();
  const form = useForm<Values>({
    resolver: zodResolver(noteSchema),
    mode: "onChange",
    defaultValues: { note },
  });

  const submit = form.handleSubmit(({ note: text }) => {
    const trimmed = text.trim();
    save.mutate(
      { buyerId, note: trimmed },
      {
        onSuccess: () => {
          toast.success("Catatan disimpan");
          form.reset({ note: trimmed });
        },
      }
    );
  });

  const { isValid, isDirty } = form.formState;
  return (
    <Form {...form}>
      <form onSubmit={submit} className="space-y-3">
        <FloatingTextarea control={form.control} name="note" label="Catatan" maxChars={NOTE_MAX} />
        <div className="flex justify-end">
          <Button
            type="submit"
            className="min-h-10"
            disabled={!isValid || !isDirty || save.isPending}
          >
            Simpan catatan
          </Button>
        </div>
      </form>
    </Form>
  );
}

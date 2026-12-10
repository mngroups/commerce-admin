"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { DynamicModal, FloatingInput, Form } from "@mono/ui";
import { useEffect } from "react";
import { type UseFormReturn, useForm } from "react-hook-form";

import { toast } from "@/lib/toast";

import { useCreateCategory, useUpdateCategory } from "../hooks/use-categories";
import { type Category, type CategoryFormInput, categoryFormSchema } from "../schema";

export type CategoryModalState = { mode: "create" } | { mode: "edit"; category: Category } | null;

const EMPTY: CategoryFormInput = { name: "", position: "" };

export function CategoryFormModal({
  state,
  nextPosition,
  onClose,
}: {
  state: CategoryModalState;
  nextPosition: number;
  onClose: () => void;
}) {
  const create = useCreateCategory();
  const update = useUpdateCategory();
  const form = useForm<CategoryFormInput, unknown, { name: string; position: number }>({
    resolver: zodResolver(categoryFormSchema),
    mode: "onChange",
    defaultValues: EMPTY,
  });
  const plain = form as unknown as UseFormReturn<CategoryFormInput>;

  useEffect(() => {
    if (!state) return;
    form.reset(
      state.mode === "edit"
        ? { name: state.category.name, position: String(state.category.position) }
        : { name: "", position: String(nextPosition) }
    );
  }, [state, nextPosition, form]);

  const submit = form.handleSubmit((body) => {
    const done = {
      onSuccess: () => {
        toast.success("Kategori disimpan");
        onClose();
      },
    };
    if (state?.mode === "edit") update.mutate({ id: state.category.id, body }, done);
    else create.mutate(body, done);
  });

  const { isValid, isDirty } = form.formState;
  return (
    <DynamicModal
      open={state !== null}
      onOpenChange={onClose}
      title={state?.mode === "edit" ? "Ubah kategori" : "Kategori baru"}
      confirmLabel="Simpan"
      cancelLabel="Batal"
      onConfirm={submit}
      confirmDisabled={!isValid || (state?.mode === "edit" && !isDirty)}
      loading={create.isPending || update.isPending}
    >
      <Form {...plain}>
        <form onSubmit={submit} className="space-y-4">
          <FloatingInput control={plain.control} name="name" label="Nama kategori" />
          <FloatingInput
            control={plain.control}
            name="position"
            label="Urutan"
            inputMode="numeric"
          />
        </form>
      </Form>
    </DynamicModal>
  );
}

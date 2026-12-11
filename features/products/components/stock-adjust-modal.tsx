"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { DynamicModal, FloatingInput, FloatingSelect, Form } from "@mono/ui";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { parseWholeNumber } from "@/lib/form-fields";
import { formatCount } from "@/lib/format";
import { toast } from "@/lib/toast";
import { useAdjustStock } from "../hooks/use-products";
import type { AdjustableType, Variant } from "../schema";

const TYPE_OPTIONS: { value: AdjustableType; label: string }[] = [
  { value: "receive", label: "Barang masuk" },
  { value: "return", label: "Retur" },
  { value: "adjust", label: "Koreksi" },
];

/** POST /v1/stock/adjust takes |qty| ≤ 100000 and a note of ≤ 255 characters. */
const MAX_QTY = 100_000;

export const stockAdjustSchema = z
  .object({
    type: z.enum(["receive", "return", "adjust"]),
    qty: z.string(),
    note: z.string().max(255, "Maksimal 255 karakter"),
  })
  .superRefine((v, ctx) => {
    const n = parseWholeNumber(v.qty);
    if (Number.isSafeInteger(n) && Math.abs(n) > MAX_QTY) {
      ctx.addIssue({ code: "custom", message: "Jumlah maksimal 100.000", path: ["qty"] });
    }
    if (v.type === "adjust") {
      if (!Number.isSafeInteger(n) || n === 0) {
        ctx.addIssue({ code: "custom", message: "Jumlah tidak boleh 0", path: ["qty"] });
      }
      if (!v.note.trim()) {
        ctx.addIssue({ code: "custom", message: "Tulis alasan koreksi", path: ["note"] });
      }
    } else if (!Number.isSafeInteger(n) || n < 1) {
      ctx.addIssue({ code: "custom", message: "Jumlah minimal 1", path: ["qty"] });
    }
  });
type Values = z.infer<typeof stockAdjustSchema>;

const EMPTY: Values = { type: "receive", qty: "", note: "" };

/** What the modal needs of a variant: the Stok page passes a stock row, the form a variant. */
export type AdjustTarget = Pick<Variant, "id" | "sku" | "on_hand">;

/** "Atur stok" for one variant: goods in, a return, or a correction (signed, with a reason). */
export function StockAdjustModal({
  variant,
  onClose,
}: {
  variant: AdjustTarget | null;
  onClose: () => void;
}) {
  const adjust = useAdjustStock();
  const form = useForm<Values>({
    resolver: zodResolver(stockAdjustSchema),
    mode: "onChange",
    defaultValues: EMPTY,
  });
  const type = form.watch("type");

  useEffect(() => {
    if (variant) form.reset(EMPTY);
  }, [variant, form]);

  // The note's rule depends on the type: re-check both when it changes.
  useEffect(() => {
    if (form.formState.isDirty) void form.trigger(["qty", "note"]);
  }, [type, form]);

  const submit = form.handleSubmit((values) => {
    if (!variant) return;
    const note = values.note.trim();
    adjust.mutate(
      {
        variant_id: variant.id,
        type: values.type,
        qty: parseWholeNumber(values.qty),
        ...(note && { note }),
      },
      {
        onSuccess: () => {
          toast.success("Stok diperbarui");
          onClose();
        },
      }
    );
  });

  const { isValid, isDirty } = form.formState;

  return (
    <DynamicModal
      open={variant !== null}
      onOpenChange={onClose}
      title="Atur stok"
      description={variant ? `${variant.sku} · fisik ${formatCount(variant.on_hand)}` : undefined}
      confirmLabel="Simpan"
      cancelLabel="Batal"
      onConfirm={submit}
      confirmDisabled={!isValid || !isDirty}
      loading={adjust.isPending}
    >
      <Form {...form}>
        <form onSubmit={submit} className="space-y-4">
          <FloatingSelect control={form.control} name="type" label="Jenis" options={TYPE_OPTIONS} />
          <FloatingInput
            control={form.control}
            name="qty"
            label="Jumlah"
            // A correction is signed (−2), so it stays plain text; the rest are counts.
            thousands={type !== "adjust"}
          />
          <FloatingInput control={form.control} name="note" label="Catatan" />
          {type === "adjust" && (
            <p className="text-xs text-muted-foreground">
              Koreksi memakai angka bertanda: −2 untuk mengurangi, 3 untuk menambah.
            </p>
          )}
        </form>
      </Form>
    </DynamicModal>
  );
}

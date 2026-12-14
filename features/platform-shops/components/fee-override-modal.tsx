"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { DynamicModal, FloatingInput, Form } from "@mono/ui";
import { useEffect } from "react";
import { type UseFormReturn, useForm } from "react-hook-form";
import { z } from "zod";

import { feePercentField, formatFeeBps } from "@/lib/fee";

import type { Plan, Subscription } from "../subscription-schema";

const schema = z.object({ fee: feePercentField });
type Input = z.input<typeof schema>;
type Output = z.output<typeof schema>;

/** 150 → "1,5"; null → "". */
const toText = (bps: number | null) =>
  bps === null ? "" : (bps / 100).toLocaleString("id-ID", { maximumFractionDigits: 2 });

/** A shop's own mall fee; empty follows the plan (sent as an explicit null). */
export function FeeOverrideModal({
  open,
  onClose,
  sub,
  plan,
  saving,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  sub: Subscription;
  plan: Plan | undefined;
  saving: boolean;
  onSave: (override: number | null) => void;
}) {
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(schema),
    mode: "onChange",
    defaultValues: { fee: toText(sub.mall_fee_bps_override) },
  });
  const plain = form as unknown as UseFormReturn<Input>;
  useEffect(() => {
    if (open) form.reset({ fee: toText(sub.mall_fee_bps_override) });
  }, [open, form, sub.mall_fee_bps_override]);

  const submit = form.handleSubmit(({ fee }) => onSave(fee));
  const { isValid, isDirty } = form.formState;
  return (
    <DynamicModal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title="Fee mall toko ini"
      description="Fee per pesanan dari mall. Berlaku untuk pesanan baru."
      confirmLabel="Simpan"
      cancelLabel="Batal"
      onConfirm={submit}
      confirmDisabled={!isValid || !isDirty}
      loading={saving}
    >
      <Form {...plain}>
        <form onSubmit={submit} className="space-y-1">
          <FloatingInput
            control={plain.control}
            name="fee"
            label="Fee mall khusus (%)"
            inputMode="decimal"
          />
          <p className="text-xs text-muted-foreground">
            {plan
              ? `Kosongkan untuk ikuti paket (${formatFeeBps(plan.mall_fee_bps)}).`
              : "Kosongkan untuk ikuti paket."}
          </p>
        </form>
      </Form>
    </DynamicModal>
  );
}

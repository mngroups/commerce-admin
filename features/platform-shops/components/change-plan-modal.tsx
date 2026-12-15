"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { DynamicModal, FloatingInput, FloatingSelect, Form } from "@mono/ui";
import { useEffect } from "react";
import { type UseFormReturn, useForm } from "react-hook-form";
import { z } from "zod";

import { PLAN_CODES } from "@/features/plan/schema";
import { feeBpsToText, feePercentField, formatFeeBps } from "@/lib/fee";
import { formatRupiah } from "@/lib/money";
import { toast } from "@/lib/toast";

import { useStartSubscription } from "../hooks/use-platform-shop";
import type { Plan, StartSubscriptionBody, Subscription } from "../subscription-schema";

const schema = z.object({
  plan_code: z.string().pipe(z.enum(PLAN_CODES, { error: "Pilih paket" })),
  status: z.enum(["trial", "active"]),
  fee: feePercentField,
});
type Input = z.input<typeof schema>;
type Output = z.output<typeof schema>;

/**
 * Starts from the current subscription: a paying shop stays active and a negotiated fee stays,
 * so changing only the plan never silently restarts a trial or drops the deal rate.
 */
const initial = (current: Subscription | null): Input => ({
  plan_code: current?.plan_code ?? "",
  status: current && current.status !== "trial" ? "active" : "trial",
  fee: feeBpsToText(current?.mall_fee_bps_override ?? null),
});

/**
 * Puts the shop on a plan. The API cancels the current subscription and starts a new period,
 * so this is also how an operator re-starts a cancelled shop.
 */
export function ChangePlanModal({
  shopId,
  open,
  onClose,
  current,
  plans,
}: {
  shopId: string;
  open: boolean;
  onClose: () => void;
  current: Subscription | null;
  plans: Plan[];
}) {
  const start = useStartSubscription(shopId);
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(schema),
    mode: "onChange",
    defaultValues: initial(current),
  });
  const plain = form as unknown as UseFormReturn<Input>;
  useEffect(() => {
    if (open) form.reset(initial(current));
  }, [open, form, current]);

  const submit = form.handleSubmit((v) => {
    const body: StartSubscriptionBody = {
      plan_code: v.plan_code,
      status: v.status,
      mall_fee_bps_override: v.fee,
    };
    start.mutate(body, {
      onSuccess: () => {
        toast.success("Paket disimpan");
        onClose();
      },
    });
  });

  const { isValid, isDirty } = form.formState;
  return (
    <DynamicModal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={current ? "Ganti paket" : "Mulai langganan"}
      description="Langganan baru dimulai hari ini; langganan lama dibatalkan."
      confirmLabel="Simpan"
      cancelLabel="Batal"
      onConfirm={submit}
      confirmDisabled={!isValid || !isDirty}
      loading={start.isPending}
    >
      <Form {...plain}>
        <form onSubmit={submit} className="space-y-4">
          <FloatingSelect
            control={plain.control}
            name="plan_code"
            label="Paket"
            options={plans
              .filter((p) => p.active)
              .map((p) => ({
                value: p.code,
                label: `${p.name} · ${formatRupiah(p.monthly_price)}/bln · fee ${formatFeeBps(p.mall_fee_bps)}`,
              }))}
          />
          <FloatingSelect
            control={plain.control}
            name="status"
            label="Status"
            options={[
              { value: "trial", label: "Uji coba (1 bulan)" },
              { value: "active", label: "Aktif" },
            ]}
          />
          <div className="space-y-1">
            <FloatingInput
              control={plain.control}
              name="fee"
              label="Fee mall khusus (%)"
              inputMode="decimal"
            />
            <p className="text-xs text-muted-foreground">Kosongkan untuk ikuti paket.</p>
          </div>
        </form>
      </Form>
    </DynamicModal>
  );
}

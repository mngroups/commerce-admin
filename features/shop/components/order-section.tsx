"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FloatingInput, Form } from "@mono/ui";
import { formatIndonesianNumber } from "@mono/utils";
import { type UseFormReturn, useForm } from "react-hook-form";
import type { z } from "zod";

import { toast } from "@/lib/toast";

import { useUpdateShopSettings } from "../hooks/use-shop-settings";
import { orderFormSchema, type ShopSettings, type ShopSettingsPatch } from "../schema";
import { SettingsCard } from "./settings-card";

type Input = z.input<typeof orderFormSchema>;
type Output = z.output<typeof orderFormSchema>;

const toForm = (s: ShopSettings): Input => ({
  order_expiry_hours: String(s.order_expiry_hours),
  flat_shipping_cost: formatIndonesianNumber(s.flat_shipping_cost),
});

export function OrderSection({ settings }: { settings: ShopSettings }) {
  const save = useUpdateShopSettings();
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(orderFormSchema),
    mode: "onChange",
    defaultValues: toForm(settings),
  });
  const plain = form as unknown as UseFormReturn<Input>;

  const submit = form.handleSubmit((values) => {
    const dirty = form.formState.dirtyFields;
    const patch: ShopSettingsPatch = {};
    if (dirty.order_expiry_hours) patch.order_expiry_hours = values.order_expiry_hours;
    if (dirty.flat_shipping_cost) patch.flat_shipping_cost = values.flat_shipping_cost;
    save.mutate(patch, {
      onSuccess: (next) => {
        toast.success("Pengaturan disimpan");
        form.reset(toForm(next));
      },
    });
  });

  const { isValid, isDirty } = form.formState;
  return (
    <SettingsCard
      id="settings-orders"
      title="Pesanan & ongkir"
      description="Pesanan transfer yang belum dibayar kedaluwarsa setelah batas ini."
      onSubmit={submit}
      canSave={isValid && isDirty}
      saving={save.isPending}
    >
      <Form {...plain}>
        <div className="grid gap-4 md:grid-cols-2">
          <FloatingInput
            control={plain.control}
            name="order_expiry_hours"
            label="Batas bayar (jam)"
            inputMode="numeric"
          />
          <FloatingInput
            control={plain.control}
            name="flat_shipping_cost"
            label="Ongkir flat"
            inputMode="numeric"
          />
        </div>
      </Form>
    </SettingsCard>
  );
}

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FloatingInput, Form } from "@mono/ui";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { toast } from "@/lib/toast";

import { useUpdateShopSettings } from "../hooks/use-shop-settings";
import { bankFormSchema, type ShopSettings } from "../schema";
import { SettingsCard } from "./settings-card";

type Values = z.infer<typeof bankFormSchema>;

const toForm = (s: ShopSettings): Values =>
  s.bank_transfer ?? { bank: "", account_number: "", account_name: "" };

/** The account buyers transfer to. The three fields always travel together. */
export function BankSection({ settings }: { settings: ShopSettings }) {
  const save = useUpdateShopSettings();
  const form = useForm<Values>({
    resolver: zodResolver(bankFormSchema),
    mode: "onChange",
    defaultValues: toForm(settings),
  });

  const submit = form.handleSubmit((bank_transfer) =>
    save.mutate(
      { bank_transfer },
      {
        onSuccess: (next) => {
          toast.success("Pengaturan disimpan");
          form.reset(toForm(next));
        },
      }
    )
  );

  const { isValid, isDirty } = form.formState;
  return (
    <SettingsCard
      id="settings-bank"
      title="Rekening transfer"
      description="Ditampilkan ke pembeli yang membayar dengan transfer manual."
      onSubmit={submit}
      canSave={isValid && isDirty}
      saving={save.isPending}
    >
      <Form {...form}>
        <div className="grid gap-4 md:grid-cols-3">
          <FloatingInput control={form.control} name="bank" label="Bank" />
          <FloatingInput
            control={form.control}
            name="account_number"
            label="Nomor rekening"
            inputMode="numeric"
          />
          <FloatingInput control={form.control} name="account_name" label="Nama pemilik rekening" />
        </div>
      </Form>
    </SettingsCard>
  );
}

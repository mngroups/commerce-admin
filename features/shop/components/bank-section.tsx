"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FloatingInput, FloatingSelect, Form } from "@mono/ui";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { toast } from "@/lib/toast";

import { BANKS, bankChoice, OTHER_BANK } from "../banks";
import { useUpdateShopSettings } from "../hooks/use-shop-settings";
import { bankFormSchema, type ShopSettings } from "../schema";
import { SettingsCard } from "./settings-card";

/** `bank_choice` is the list's pick (or "Bank lain"); only `bank` itself is saved. */
const formSchema = bankFormSchema.extend({ bank_choice: z.string() });
type Values = z.infer<typeof formSchema>;

const toForm = (s: ShopSettings): Values => {
  const saved = s.bank_transfer ?? { bank: "", account_number: "", account_name: "" };
  return { ...saved, bank_choice: bankChoice(saved.bank) };
};

/** The account buyers transfer to. The three fields always travel together. */
export function BankSection({ settings }: { settings: ShopSettings }) {
  const save = useUpdateShopSettings();
  const form = useForm<Values>({
    resolver: zodResolver(formSchema),
    mode: "onChange",
    defaultValues: toForm(settings),
  });

  const submit = form.handleSubmit(({ bank, account_number, account_name }) =>
    save.mutate(
      { bank_transfer: { bank, account_number, account_name } },
      {
        onSuccess: (next) => {
          toast.success("Pengaturan disimpan");
          form.reset(toForm(next));
        },
      }
    )
  );

  const choice = form.watch("bank_choice");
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
          <FloatingSelect
            control={form.control}
            name="bank_choice"
            label="Bank"
            searchable
            searchPlaceholder="Cari bank"
            options={[...BANKS, OTHER_BANK].map((b) => ({ value: b, label: b }))}
            onOptionSelect={({ value }) =>
              // A listed bank is its own name; "Bank lain" starts a blank name to type.
              form.setValue("bank", value === OTHER_BANK ? "" : value, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
          />
          {choice === OTHER_BANK && (
            <FloatingInput control={form.control} name="bank" label="Nama bank" />
          )}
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

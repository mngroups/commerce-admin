"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, FloatingInput, FloatingSelect, Form } from "@mono/ui";
import { useState } from "react";
import { type UseFormReturn, useForm } from "react-hook-form";
import type { z } from "zod";

import { useShopPlan } from "@/features/plan/hooks/use-shop-plan";
import { domainLock } from "@/features/plan/lock";
import { TIMEZONE_OPTIONS } from "@/lib/timezone";
import { toast } from "@/lib/toast";

import { useUpdateShopSettings } from "../hooks/use-shop-settings";
import { profileFormSchema, type ShopSettings, type ShopSettingsPatch } from "../schema";
import { useSingleShop } from "../shop-context";
import { RemoveDomainModal } from "./remove-domain-modal";
import { SettingsCard } from "./settings-card";

type Input = z.input<typeof profileFormSchema>;
type Output = z.output<typeof profileFormSchema>;

const toForm = (s: ShopSettings): Input => ({
  name: s.name,
  domain: s.domain ?? "",
  timezone: s.timezone,
});

export function ProfileSection({ settings }: { settings: ShopSettings }) {
  const singleShop = useSingleShop();
  const lock = domainLock(useShopPlan().data);
  const save = useUpdateShopSettings();
  const [removing, setRemoving] = useState(false);
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(profileFormSchema),
    mode: "onChange",
    defaultValues: toForm(settings),
  });
  const plain = form as unknown as UseFormReturn<Input>;

  const submit = form.handleSubmit((values) => {
    const dirty = form.formState.dirtyFields;
    const patch: ShopSettingsPatch = {};
    if (dirty.name) patch.name = values.name;
    if (dirty.domain && !singleShop && !lock) patch.domain = values.domain;
    if (dirty.timezone) patch.timezone = values.timezone;
    save.mutate(patch, {
      onSuccess: (next) => {
        toast.success("Pengaturan disimpan");
        form.reset(toForm(next));
      },
    });
  });

  const { isValid, isDirty } = form.formState;
  return (
    <>
      <SettingsCard
        id="settings-profile"
        title="Profil toko"
        onSubmit={submit}
        canSave={isValid && isDirty}
        saving={save.isPending}
      >
        <Form {...plain}>
          <FloatingInput control={plain.control} name="name" label="Nama toko" />
          {!singleShop && (
            <div className="space-y-1">
              <FloatingInput
                control={plain.control}
                name="domain"
                label="Domain"
                autoCapitalize="none"
                spellCheck={false}
                disabled={lock !== null}
              />
              <p className="text-xs text-muted-foreground">
                {lock ?? "Contoh: toko.contoh.id. Kosongkan untuk memakai alamat bawaan."}
              </p>
              {lock && settings.domain && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-10"
                  onClick={() => setRemoving(true)}
                >
                  Hapus domain
                </Button>
              )}
            </div>
          )}
          <div className="space-y-1">
            <FloatingSelect
              control={plain.control}
              name="timezone"
              label="Zona waktu toko"
              options={TIMEZONE_OPTIONS}
            />
            <p className="text-xs text-muted-foreground">
              Jam pesanan, laporan, dan periode voucher mengikuti zona ini.
            </p>
          </div>
        </Form>
      </SettingsCard>
      <RemoveDomainModal
        domain={removing ? settings.domain : null}
        onClose={() => setRemoving(false)}
        onRemoved={() => form.resetField("domain", { defaultValue: "" })}
      />
    </>
  );
}

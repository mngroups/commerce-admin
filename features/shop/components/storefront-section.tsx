"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, FloatingInput, Form } from "@mono/ui";
import { type UseFormReturn, useForm } from "react-hook-form";
import type { z } from "zod";

import { toast } from "@/lib/toast";

import { useUpdateShopSettings } from "../hooks/use-shop-settings";
import { type ShopSettings, type ShopSettingsPatch, storefrontFormSchema } from "../schema";
import { SettingsCard } from "./settings-card";

type Input = z.input<typeof storefrontFormSchema>;
type Output = z.output<typeof storefrontFormSchema>;

const toForm = (s: ShopSettings): Input => ({
  storefront_revalidate_url: s.storefront_revalidate_url ?? "",
  secret: "",
});

/**
 * Where the API pings the storefront after a catalog change. The secret is write-only: the
 * field starts blank, a blank field keeps the stored one, and "Hapus rahasia" removes it.
 */
export function StorefrontSection({ settings }: { settings: ShopSettings }) {
  const save = useUpdateShopSettings();
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(storefrontFormSchema),
    mode: "onChange",
    defaultValues: toForm(settings),
  });
  const plain = form as unknown as UseFormReturn<Input>;
  const done = {
    onSuccess: (next: ShopSettings) => {
      toast.success("Pengaturan disimpan");
      form.reset(toForm(next));
    },
  };

  const submit = form.handleSubmit((values) => {
    const patch: ShopSettingsPatch = {};
    if (form.formState.dirtyFields.storefront_revalidate_url) {
      patch.storefront_revalidate_url = values.storefront_revalidate_url;
    }
    if (values.secret) patch.storefront_revalidate_secret = values.secret;
    save.mutate(patch, done);
  });

  const { isValid, isDirty } = form.formState;
  return (
    <SettingsCard
      id="settings-storefront"
      title="Storefront"
      description="Storefront diperbarui otomatis saat katalog berubah."
      onSubmit={submit}
      canSave={isValid && isDirty}
      saving={save.isPending}
      extraActions={
        settings.has_revalidate_secret && (
          <Button
            type="button"
            variant="outline"
            className="min-h-10"
            disabled={save.isPending}
            onClick={() => save.mutate({ storefront_revalidate_secret: null }, done)}
          >
            Hapus rahasia
          </Button>
        )
      }
    >
      <Form {...plain}>
        <FloatingInput
          control={plain.control}
          name="storefront_revalidate_url"
          label="URL revalidate"
          inputMode="url"
          autoCapitalize="none"
          spellCheck={false}
        />
        <div className="space-y-1">
          <FloatingInput
            control={plain.control}
            name="secret"
            label="Rahasia revalidate"
            type="password"
            autoComplete="new-password"
          />
          <p className="text-xs text-muted-foreground">
            {settings.has_revalidate_secret ? (
              <>
                <span>Tersimpan</span>. Kosongkan untuk tetap memakai rahasia lama.
              </>
            ) : (
              "Belum ada rahasia."
            )}
          </p>
        </div>
      </Form>
    </SettingsCard>
  );
}

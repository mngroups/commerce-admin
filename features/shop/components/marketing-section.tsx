"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Can } from "@mono/auth/react";
import { FloatingInput, Form, Skeleton } from "@mono/ui";
import { type UseFormReturn, useForm } from "react-hook-form";
import type { z } from "zod";

import { ListError } from "@/components/list-states";
import { toast } from "@/lib/toast";

import { useShopMarketing, useUpdateShopMarketing } from "../hooks/use-shop-marketing";
import { marketingFormSchema, type ShopMarketing, type ShopMarketingPatch } from "../schema";
import { SettingsCard } from "./settings-card";

type Input = z.input<typeof marketingFormSchema>;
type Output = z.output<typeof marketingFormSchema>;

const FIELDS = [
  ["ga4_id", "ID Google Analytics 4", "Contoh: G-ABC123XYZ"],
  ["meta_pixel_id", "ID Meta Pixel", "Dari Meta Events Manager, 15–16 angka"],
  ["tiktok_pixel_id", "ID TikTok Pixel", "Dari TikTok Ads Manager → Events"],
  [
    "google_site_verification",
    "Verifikasi Google Search Console",
    "Tempel kode atau tag meta dari Search Console (metode tag HTML)",
  ],
] as const;

const toForm = (m: ShopMarketing): Input => ({
  ga4_id: m.ga4_id ?? "",
  meta_pixel_id: m.meta_pixel_id ?? "",
  tiktok_pixel_id: m.tiktok_pixel_id ?? "",
  google_site_verification: m.google_site_verification ?? "",
});

function MarketingForm({ marketing }: { marketing: ShopMarketing }) {
  const save = useUpdateShopMarketing();
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(marketingFormSchema),
    mode: "onChange",
    defaultValues: toForm(marketing),
  });
  const plain = form as unknown as UseFormReturn<Input>;

  const submit = form.handleSubmit((values) => {
    const dirty = form.formState.dirtyFields;
    const patch: ShopMarketingPatch = {};
    for (const [name] of FIELDS) if (dirty[name]) patch[name] = values[name];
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
      id="settings-marketing"
      title="Pemasaran"
      description="Pasang pixel dan verifikasi Search Console untuk toko Anda."
      onSubmit={submit}
      canSave={isValid && isDirty}
      saving={save.isPending}
    >
      <Form {...plain}>
        {FIELDS.map(([name, label, hint]) => (
          <div key={name} className="space-y-1">
            <FloatingInput
              control={plain.control}
              name={name}
              label={label}
              autoCapitalize="none"
              spellCheck={false}
            />
            <p className="text-xs text-muted-foreground">{hint}</p>
          </div>
        ))}
        <p className="text-xs text-muted-foreground">
          Pixel aktif setelah pembeli menyetujui cookie di toko. Toko mode uji tidak mengirim data.
        </p>
      </Form>
    </SettingsCard>
  );
}

function MarketingCard() {
  const { data, isLoading, isError, refetch } = useShopMarketing();
  if (isLoading) return <Skeleton data-testid="marketing-skeleton" className="h-40 rounded-2xl" />;
  if (isError || !data) {
    return <ListError message="Gagal memuat pengaturan pemasaran" onRetry={() => refetch()} />;
  }
  return <MarketingForm marketing={data} />;
}

/** Pemasaran: tracking ids and Search Console; owners and staff with shop.settings:manage only. */
export function MarketingSection() {
  return (
    <Can perm="shop.settings:manage">
      <MarketingCard />
    </Can>
  );
}

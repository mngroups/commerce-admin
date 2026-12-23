"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Can } from "@mono/auth/react";
import {
  FloatingInput,
  FloatingSelect,
  FloatingTextarea,
  Form,
  Label,
  Skeleton,
  Switch,
} from "@mono/ui";
import Link from "next/link";
import { Controller, type UseFormReturn, useForm } from "react-hook-form";
import type { z } from "zod";

import { ListError } from "@/components/list-states";
import { FaqEditor } from "@/features/geo/components/faq-editor";
import {
  CONDITIONS_MAX,
  NOTE_MAX,
  type ShopInfo,
  STORE_FAQ_MAX,
  STORY_MAX,
  shopInfoFormSchema,
  toShopInfoForm,
} from "@/features/geo/schema";
import { PlanLockNotice } from "@/features/plan/components/plan-lock-notice";
import { useShopPlan } from "@/features/plan/hooks/use-shop-plan";
import { aiLock } from "@/features/plan/lock";
import { toast } from "@/lib/toast";

import { useShopInfo, useUpdateShopInfo } from "../hooks/use-shop-info";
import { SettingsCard } from "./settings-card";

type Input = z.input<typeof shopInfoFormSchema>;
type Output = z.output<typeof shopInfoFormSchema>;

export const INFO_HELP =
  "Jawaban yang jelas memudahkan Google dan asisten AI (ChatGPT, Gemini, Perplexity) merekomendasikan toko Anda.";

function Counter({ value, max }: { value: string; max: number }) {
  return (
    <p
      aria-live="polite"
      className={`text-right text-xs tabular-nums ${value.length > max ? "text-destructive" : "text-muted-foreground"}`}
    >
      {value.length}/{max}
    </p>
  );
}

function InfoForm({ info, locked }: { info: ShopInfo; locked: string | null }) {
  const save = useUpdateShopInfo();
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(shopInfoFormSchema),
    mode: "onChange",
    defaultValues: toShopInfoForm(info),
  });
  const plain = form as unknown as UseFormReturn<Input>;
  const [story, shippingNote, accepted, conditions] = form.watch([
    "story",
    "shipping_note",
    "return_accepted",
    "return_conditions",
  ]);

  const submit = form.handleSubmit((values) => {
    save.mutate(values, {
      onSuccess: (res) => {
        toast.success("Info toko disimpan");
        form.reset(toShopInfoForm(res.info));
      },
    });
  });

  const { isValid, isDirty, errors } = form.formState;
  const faqErrors = errors.faq as
    | ({ question?: { message?: string }; answer?: { message?: string } } | undefined)[]
    | undefined;

  return (
    <SettingsCard
      id="settings-info"
      title="Info toko & visibilitas AI"
      description={INFO_HELP}
      onSubmit={submit}
      canSave={!locked && isValid && isDirty}
      saving={save.isPending}
    >
      <Form {...plain}>
        {locked && (
          <PlanLockNotice>
            <p className="font-medium">{locked}</p>
            <p className="text-muted-foreground">
              Naik paket untuk memakainya.{" "}
              <Link href="/pengaturan/paket" className="font-medium text-primary hover:underline">
                Lihat paket
              </Link>
            </p>
          </PlanLockNotice>
        )}
        <fieldset disabled={!!locked} className="min-w-0 space-y-6">
          <div className="space-y-1">
            <FloatingTextarea control={plain.control} name="story" label="Cerita toko" rows={5} />
            <Counter value={story} max={STORY_MAX} />
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold">Pengiriman</h3>
            <FloatingInput
              control={plain.control}
              name="processing_days"
              label="Lama proses (hari kerja, 0–14)"
              inputMode="numeric"
            />
            <div className="space-y-1">
              <FloatingTextarea
                control={plain.control}
                name="shipping_note"
                label="Catatan pengiriman"
                rows={3}
              />
              <Counter value={shippingNote} max={NOTE_MAX} />
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold">Pengembalian</h3>
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="return-accepted">Terima retur</Label>
              <Controller
                control={plain.control}
                name="return_accepted"
                render={({ field }) => (
                  <Switch
                    id="return-accepted"
                    checked={field.value}
                    disabled={!!locked}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </div>
            {accepted && (
              <div className="grid gap-4 md:grid-cols-2">
                <FloatingInput
                  control={plain.control}
                  name="return_days"
                  label="Lama retur (hari, 1–30)"
                  inputMode="numeric"
                />
                <FloatingSelect
                  control={plain.control}
                  name="return_fee_paid_by"
                  label="Ongkir retur ditanggung"
                  options={[
                    { value: "buyer", label: "Pembeli" },
                    { value: "seller", label: "Penjual" },
                  ]}
                />
              </div>
            )}
            <div className="space-y-1">
              <FloatingTextarea
                control={plain.control}
                name="return_conditions"
                label="Syarat retur"
                rows={3}
              />
              <Counter value={conditions} max={CONDITIONS_MAX} />
              {!accepted && (
                <p className="text-xs text-muted-foreground">
                  Matikan “Terima retur” dan isi syarat untuk menyatakan toko tidak menerima retur.
                  Pengembalian dana otomatis untuk pesanan yang belum dikirim tetap berlaku.
                </p>
              )}
            </div>
          </div>

          <Controller
            control={plain.control}
            name="faq"
            render={({ field }) => (
              <FaqEditor
                label="FAQ toko"
                items={field.value}
                max={STORE_FAQ_MAX}
                disabled={!!locked}
                errors={faqErrors?.map((e) =>
                  e ? { question: e.question?.message, answer: e.answer?.message } : undefined
                )}
                onChange={(items) => field.onChange(items)}
              />
            )}
          />
        </fieldset>
      </Form>
    </SettingsCard>
  );
}

const LOCKED_FALLBACK = "Info toko dan visibilitas AI tersedia mulai paket Tumbuh.";

function InfoCard() {
  const { data, isLoading, isError, refetch } = useShopInfo();
  const plan = useShopPlan().data;
  if (isLoading) return <Skeleton data-testid="info-skeleton" className="h-40 rounded-2xl" />;
  if (isError || !data) {
    return <ListError message="Gagal memuat info toko" onRetry={() => refetch()} />;
  }
  const locked = data.locked ? (aiLock(plan) ?? LOCKED_FALLBACK) : null;
  return <InfoForm info={data.info} locked={locked} />;
}

/**
 * Info toko & visibilitas AI: the story, shipping and return policy and FAQ the storefront shows
 * on its info page; owners and staff with shop.settings:manage only, locked on a plan without it.
 */
export function InfoSection() {
  return (
    <Can perm="shop.settings:manage">
      <InfoCard />
    </Can>
  );
}

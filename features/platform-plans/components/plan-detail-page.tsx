"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { PLAN_FEATURES } from "@mono/commerce";
import { Button, FloatingInput, Form, PageHeader, Skeleton } from "@mono/ui";
import Link from "next/link";
import { useEffect, useState } from "react";
import { type UseFormReturn, useForm } from "react-hook-form";

import { ListEmpty, ListError } from "@/components/list-states";
import { usePlans } from "@/features/platform-shops/hooks/use-platform-shop";
import { SettingsCard } from "@/features/shop/components/settings-card";
import { toast } from "@/lib/toast";

import {
  formValuesOf,
  type PlanFormInput,
  type PlanFormOutput,
  patchOf,
  planFormSchema,
} from "../form";
import { usePlan, useUpdatePlan } from "../hooks/use-platform-plans";
import { COUNT_LIMITS, type PlanView } from "../schema";
import { LimitField, ToggleRow, YearlyHelp } from "./plan-fields";
import { PlanHistory } from "./plan-history";
import { ReviewChangesModal } from "./review-changes-modal";

const BACK = { href: "/platform/paket", label: "Kembali ke daftar paket" };

/**
 * Edits against `base`, the plan as the operator loaded it: a save sends what differs from it,
 * with its `updated_at`, so someone else's newer save is refused rather than overwritten.
 */
function PlanForm({ plan, reload }: { plan: PlanView; reload: () => Promise<PlanView | null> }) {
  const [base, setBase] = useState(plan);
  const [reviewing, setReviewing] = useState(false);
  const [reloadFailed, setReloadFailed] = useState(false);
  const save = useUpdatePlan(plan.code);
  const plans = usePlans();
  const form = useForm<PlanFormInput, unknown, PlanFormOutput>({
    resolver: zodResolver(planFormSchema),
    mode: "onChange",
    defaultValues: formValuesOf(plan),
  });
  const plain = form as unknown as UseFormReturn<PlanFormInput>;
  // Read `dirtyFields` so `keepDirtyValues` knows what was typed.
  const { dirtyFields } = form.formState;

  /** Loads `next` under the form; what the operator changed stays. */
  const rebase = (next: PlanView) => {
    // A limit's number and its "Tanpa batas" switch are one answer: keep both or neither.
    const limits = COUNT_LIMITS.filter(
      (key) => dirtyFields[key]?.value || dirtyFields[key]?.unlimited
    ).map((key) => [key, { ...form.getValues(key) }] as const);
    setBase(next);
    form.reset(formValuesOf(next), { keepDirtyValues: true });
    for (const [key, typed] of limits) {
      form.setValue(`${key}.unlimited`, typed.unlimited, { shouldDirty: true });
      form.setValue(`${key}.value`, typed.value, { shouldDirty: true });
    }
  };

  // An untouched form follows a newer plan from a background refetch.
  useEffect(() => {
    const untouched = JSON.stringify(form.getValues()) === JSON.stringify(formValuesOf(base));
    if (untouched && plan.updated_at > base.updated_at) {
      setBase(plan);
      form.reset(formValuesOf(plan));
    }
  }, [plan, base, form]);

  const parsed = planFormSchema.safeParse(form.watch());
  const patch = parsed.success ? patchOf(base, parsed.data) : {};
  const changed = Object.keys(patch).length > 0;
  const active = form.watch("active");
  const holder = plans.data?.find((p) => p.recommended && p.code !== plan.code);

  const dismiss = () => {
    setReviewing(false);
    setReloadFailed(false);
    save.reset();
  };
  // A save in flight keeps its dialog: its outcome must reach the operator and the form.
  const close = () => {
    if (!save.isPending) dismiss();
  };
  const review = () => {
    setReviewing(true);
    // For the shop count as it is now; the baseline of the edit stays.
    void reload();
  };
  const confirm = () =>
    save.mutate(
      { ...patch, expected_updated_at: base.updated_at },
      {
        onSuccess: (saved) => {
          setBase(saved);
          form.reset(formValuesOf(saved));
          setReviewing(false);
          toast.success("Paket disimpan");
        },
      }
    );
  const reloadUnder = async () => {
    setReloadFailed(false);
    const next = await reload();
    if (!next) return setReloadFailed(true);
    rebase(next);
    dismiss();
  };

  return (
    <>
      <Form {...plain}>
        <form
          noValidate
          className="space-y-6"
          onSubmit={(event) => {
            event.preventDefault();
            if (changed) review();
          }}
        >
          <SettingsCard id="plan-price" title="Harga">
            <div className="space-y-4">
              <FloatingInput
                control={plain.control}
                name="monthly"
                label="Harga bulanan"
                prefix="Rp"
                thousands
              />
              <div className="space-y-2">
                <FloatingInput
                  control={plain.control}
                  name="annual"
                  label="Harga tahunan"
                  prefix="Rp"
                  thousands
                />
                <YearlyHelp form={plain} />
              </div>
              <ToggleRow
                control={plain.control}
                name="price_from"
                label="Harga langganan “mulai dari”"
              />
              <FloatingInput
                control={plain.control}
                name="setup"
                label="Biaya setup"
                prefix="Rp"
                thousands
              />
              <ToggleRow
                control={plain.control}
                name="setup_from"
                label="Biaya setup “mulai dari”"
              />
              <FloatingInput
                control={plain.control}
                name="fee"
                label="Fee mall (%)"
                inputMode="decimal"
              />
              <div className="space-y-3 border-t pt-4">
                <ToggleRow
                  control={plain.control}
                  name="active"
                  label="Dijual"
                  description="Paket yang tidak dijual tetap dipakai toko yang sudah berlangganan."
                />
                <ToggleRow
                  control={plain.control}
                  name="recommended"
                  label="Direkomendasikan"
                  description="Hanya satu paket yang memakai tanda ini."
                  disabled={!active}
                />
              </div>
            </div>
          </SettingsCard>
          <SettingsCard id="plan-limits" title="Batas dan fitur">
            <div className="space-y-4">
              <LimitField
                form={plain}
                name="max_products"
                label="Batas produk"
                unlimitedLabel="Produk tanpa batas"
              />
              <LimitField
                form={plain}
                name="max_staff"
                label="Batas akun admin"
                unlimitedLabel="Akun admin tanpa batas"
              />
              <LimitField
                form={plain}
                name="themes"
                label="Batas tema"
                unlimitedLabel="Tema tanpa batas"
              />
              <div className="space-y-3 border-t pt-4">
                {PLAN_FEATURES.map((f) => (
                  <ToggleRow
                    key={f.key}
                    control={plain.control}
                    name={`features.${f.key}`}
                    label={f.label}
                    description={f.description}
                  />
                ))}
              </div>
            </div>
          </SettingsCard>
          <div className="flex flex-col sm:flex-row sm:justify-end">
            <Button type="submit" className="min-h-11" disabled={!changed}>
              Tinjau perubahan
            </Button>
          </div>
        </form>
      </Form>
      <ReviewChangesModal
        open={reviewing}
        onClose={close}
        onConfirm={confirm}
        onReload={() => void reloadUnder()}
        plan={base}
        shopCount={plan.shop_count}
        reloadFailed={reloadFailed}
        patch={patch}
        badgeFrom={holder?.name}
        saving={save.isPending}
        error={save.error}
      />
    </>
  );
}

/** One plan for an MN operator: its prices, its limits and features, and its history. */
export function PlanDetailPage({ code }: { code: string }) {
  const { data: plan, isLoading, isError, refetch } = usePlan(code);

  let body: React.ReactNode;
  if (isLoading)
    body = <Skeleton data-testid="plan-detail-skeleton" className="h-96 rounded-2xl" />;
  else if (isError && plan === undefined)
    body = <ListError message="Gagal memuat paket" onRetry={() => refetch()} />;
  else if (!plan) body = <ListEmpty message="Paket tidak ditemukan" />;
  else
    body = (
      <>
        <PlanForm
          key={plan.code}
          plan={plan}
          reload={async () => {
            // A failed refetch still carries the old plan.
            const result = await refetch();
            return result.isError ? null : (result.data ?? null);
          }}
        />
        <PlanHistory code={plan.code} />
      </>
    );

  return (
    <div className="mx-auto max-w-3xl min-w-0 space-y-6 md:space-y-8">
      <PageHeader
        title={plan?.name ?? "Paket"}
        subtitle={plan ? `${plan.shop_count} toko memakai paket ini` : undefined}
        back={BACK}
        linkComponent={Link}
      />
      {body}
    </div>
  );
}

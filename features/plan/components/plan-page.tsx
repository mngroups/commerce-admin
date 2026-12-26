"use client";

import { InfoNote, PageHeader, Skeleton, StatusLabel } from "@mono/ui";
import Link from "next/link";
import type { ReactNode } from "react";
import { ListError } from "@/components/list-states";
import { LocalDate } from "@/components/local-time";
import { SettingsCard } from "@/features/shop/components/settings-card";
import { formatFeeBps, SUBSCRIPTION_STATUS_LABELS } from "@/lib/fee";
import { formatRupiah } from "@/lib/money";

import { useShopPlan, useStaffUsage } from "../hooks/use-shop-plan";
import { staffText } from "../lock";
import type { PlanLimits, ShopPlan } from "../schema";

type ShopPlanFeature = ShopPlan["features"][number];

function Row({
  label,
  unlockedBy,
  children,
}: {
  label: string;
  /** The plan that lifts this limit, when it is in the way. */
  unlockedBy?: string | null;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right text-sm font-medium break-words">
        {children}
        {unlockedBy && (
          <span className="block text-xs font-normal text-muted-foreground">
            Tersedia di paket {unlockedBy}
          </span>
        )}
      </dd>
    </div>
  );
}

function CurrentPlan({ data }: { data: ShopPlan }) {
  const { plan, status } = data;
  if (!plan) {
    return (
      <SettingsCard id="plan-current" title="Paket kamu">
        <p className="text-sm text-muted-foreground">
          {data.limits_plan_name
            ? `Toko belum punya paket. Batas paket ${data.limits_plan_name} berlaku.`
            : "Toko belum punya paket. Hubungi tim Omza."}
        </p>
      </SettingsCard>
    );
  }
  const state = status ? SUBSCRIPTION_STATUS_LABELS[status] : null;
  return (
    <SettingsCard id="plan-current" title="Paket kamu">
      {status === "setup" && (
        <InfoNote
          className="mb-3"
          description="Toko sedang disiapkan. Gratis 1 bulan dimulai saat toko dibuka."
        />
      )}
      <dl className="divide-y">
        <Row label="Paket">{plan.name}</Row>
        {state && (
          <Row label="Status">
            <StatusLabel tone={state.tone}>{state.label}</StatusLabel>
          </Row>
        )}
        {/* A shop being prepared has no period yet. */}
        {status !== "setup" && data.current_period_end && (
          <Row label="Periode berakhir">
            <LocalDate iso={data.current_period_end} />
          </Row>
        )}
        <Row label="Harga">{`${formatRupiah(plan.monthly_price)} / bulan`}</Row>
        {data.mall_fee_bps !== null && (
          <Row label="Fee mall per pesanan">{formatFeeBps(data.mall_fee_bps)}</Row>
        )}
      </dl>
    </SettingsCard>
  );
}

/** One catalog feature: label and what it is, whether the plan has it, and where to get it. */
function FeatureRow({ feature }: { feature: ShopPlanFeature }) {
  return (
    <div
      data-testid={`plan-feature-${feature.key}`}
      className="flex min-w-0 items-start justify-between gap-x-4 py-2"
    >
      <dt className="min-w-0 text-sm text-muted-foreground">
        <span className="block break-words">{feature.label}</span>
        <span className="block text-xs">{feature.description}</span>
      </dt>
      <dd className="max-w-[50%] shrink-0 text-right text-sm font-medium break-words">
        {feature.has ? "Ya" : "Tidak"}
        {!feature.has && (
          <span className="block text-xs font-normal text-muted-foreground">
            {feature.unlocked_by
              ? `Tersedia di paket ${feature.unlocked_by}`
              : "Hubungi tim Omza untuk naik paket."}
          </span>
        )}
      </dd>
    </div>
  );
}

const isFull = (used: number | null, max: number | null) =>
  used !== null && max !== null && used >= max;

function PlanLimitsCard({ limits, data }: { limits: PlanLimits; data: ShopPlan }) {
  const staff = useStaffUsage().data ?? { max: limits.max_staff, used: null };
  const { usage, unlocks } = data;
  return (
    <SettingsCard
      id="plan-limits"
      title="Batas paket"
      description="Untuk naik paket, hubungi tim Omza."
    >
      <dl className="divide-y">
        <Row
          label="Produk"
          unlockedBy={isFull(usage.products, limits.max_products) ? unlocks.more_products : null}
        >
          {`${usage.products} / ${limits.max_products ?? "Tanpa batas"}`}
        </Row>
        <Row label="Staf" unlockedBy={isFull(staff.used, staff.max) ? unlocks.more_staff : null}>
          {staffText(staff)}
        </Row>
        <Row label="Tema">{limits.themes === null ? "Semua tema" : `${limits.themes} tema`}</Row>
        {data.features.map((feature) => (
          <FeatureRow key={feature.key} feature={feature} />
        ))}
      </dl>
    </SettingsCard>
  );
}

/** Pengaturan → Paket: the shop's Omza plan, mall fee and limits (read-only; MN changes plans). */
export function PlanPage() {
  const { data, isLoading, isError, refetch } = useShopPlan();

  let body: ReactNode;
  if (isLoading) {
    body = (
      <div data-testid="plan-skeleton" className="space-y-6">
        <Skeleton className="h-40 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
      </div>
    );
  } else if (isError || !data) {
    body = <ListError message="Gagal memuat paket" onRetry={() => refetch()} />;
  } else {
    body = (
      <div className="min-w-0 space-y-6">
        <CurrentPlan data={data} />
        {data.limits && <PlanLimitsCard limits={data.limits} data={data} />}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl min-w-0 space-y-6 md:space-y-8">
      <PageHeader
        title="Paket"
        subtitle="Paket Omza, fee mall, dan batas toko"
        linkComponent={Link}
      />
      {body}
    </div>
  );
}

"use client";

import { PageHeader, Skeleton, StatusLabel } from "@mono/ui";
import Link from "next/link";
import type { ReactNode } from "react";

import { ListError } from "@/components/list-states";
import { SettingsCard } from "@/features/shop/components/settings-card";
import { formatFeeBps, SUBSCRIPTION_STATUS_LABELS } from "@/lib/fee";
import { formatDate } from "@/lib/format";
import { formatRupiah } from "@/lib/money";

import { useShopPlan } from "../hooks/use-shop-plan";
import type { ShopPlan } from "../schema";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm font-medium break-words">{children}</dd>
    </div>
  );
}

function PlanCards({ data }: { data: ShopPlan }) {
  const { plan, status, limits } = data;
  if (!plan || !limits) {
    return (
      <SettingsCard id="plan-current" title="Paket kamu">
        <p className="text-sm text-muted-foreground">Toko belum punya paket. Hubungi tim Omza.</p>
      </SettingsCard>
    );
  }
  const state = status ? SUBSCRIPTION_STATUS_LABELS[status] : null;
  return (
    <>
      <SettingsCard id="plan-current" title="Paket kamu">
        <dl className="divide-y">
          <Row label="Paket">{plan.name}</Row>
          {state && (
            <Row label="Status">
              <StatusLabel tone={state.tone}>{state.label}</StatusLabel>
            </Row>
          )}
          {data.current_period_end && (
            <Row label="Periode berakhir">{formatDate(data.current_period_end)}</Row>
          )}
          <Row label="Harga">{`${formatRupiah(plan.monthly_price)} / bulan`}</Row>
          {data.mall_fee_bps !== null && (
            <Row label="Fee mall per pesanan">{formatFeeBps(data.mall_fee_bps)}</Row>
          )}
        </dl>
      </SettingsCard>
      <SettingsCard
        id="plan-limits"
        title="Batas paket"
        description="Untuk naik paket, hubungi tim Omza."
      >
        <dl className="divide-y">
          <Row label="Produk">
            {`${data.usage.products} / ${limits.max_products ?? "Tanpa batas"}`}
          </Row>
          <Row label="Domain sendiri">{limits.custom_domain ? "Ya" : "Tidak"}</Row>
        </dl>
      </SettingsCard>
    </>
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
        <PlanCards data={data} />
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

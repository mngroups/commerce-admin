"use client";

import { useCan } from "@mono/auth/react";
import { useModalParam } from "@mono/hooks/next";
import { Button, DynamicModal, Skeleton, StatusLabel } from "@mono/ui";
import Link from "next/link";
import type { ReactNode } from "react";
import { SettingsCard } from "@/features/shop/components/settings-card";
import { formatFeeBps, SUBSCRIPTION_STATUS_LABELS } from "@/lib/fee";
import { formatDate } from "@/lib/format";
import { formatRupiah } from "@/lib/money";
import { PLATFORM_TIMEZONE } from "@/lib/timezone";
import { toast } from "@/lib/toast";

import { useChangeSubscription, usePlans, useSubscription } from "../hooks/use-platform-shop";
import type { PlatformShop } from "../schema";
import type { Plan, SetupState, Subscription } from "../subscription-schema";
import { ChangePlanModal } from "./change-plan-modal";
import { FeeOverrideModal } from "./fee-override-modal";
import { OpenShopModal } from "./open-shop-modal";
import { SetupInvoiceModal } from "./setup-invoice-modal";

const MODES = ["plan", "fee", "cancel", "setup", "open"] as const;

const SETUP_LABELS: Record<SetupState, string> = {
  none: "Belum ditagih",
  unpaid: "Belum dibayar",
  partial: "Sebagian",
  paid: "Lunas",
  waived: "Tanpa biaya",
};
/** Stable while the plans load, so the change modal is not reset on each render. */
const NO_PLANS: Plan[] = [];

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 gap-1 py-2 sm:grid-cols-[10rem_1fr] sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm break-words">{children}</dd>
    </div>
  );
}

/** "1,5 % (khusus; paket 3 %)" with an override, else the plan's rate. */
export function feeText(sub: Subscription, plan: Plan | undefined): string {
  const fee = formatFeeBps(sub.effective_mall_fee_bps);
  if (sub.mall_fee_bps_override === null) return fee;
  return plan ? `${fee} (khusus; paket ${formatFeeBps(plan.mall_fee_bps)})` : `${fee} (khusus)`;
}

function SubscriptionLines({
  sub,
  plan,
  canBill,
}: {
  sub: Subscription;
  plan: Plan | undefined;
  canBill: boolean;
}) {
  const state = SUBSCRIPTION_STATUS_LABELS[sub.status];
  return (
    <dl className="divide-y">
      <Row label="Paket">{plan?.name ?? sub.plan_code}</Row>
      <Row label="Status">
        <StatusLabel tone={state.tone}>{state.label}</StatusLabel>
      </Row>
      {sub.setup_state && sub.status !== "cancelled" && (
        <Row label="Setup">
          {SETUP_LABELS[sub.setup_state]}
          {canBill && (sub.setup_state === "unpaid" || sub.setup_state === "partial") && (
            <Link
              href="/platform/tagihan"
              className="flex min-h-10 items-center underline sm:ml-3 sm:inline-flex sm:min-h-0"
            >
              Lihat di Tagihan toko
            </Link>
          )}
        </Row>
      )}
      {sub.opened_at && sub.opened_unpaid && (
        <Row label="Dibuka">{`${formatDate(sub.opened_at, PLATFORM_TIMEZONE)}, sebelum setup lunas`}</Row>
      )}
      {/* A shop being prepared has no period yet. */}
      {sub.status !== "setup" && sub.current_period_end && (
        <Row label="Periode berakhir">{formatDate(sub.current_period_end, PLATFORM_TIMEZONE)}</Row>
      )}
      {sub.agreed_monthly_price !== undefined && (
        <>
          <Row label="Harga bulanan disepakati">{formatRupiah(sub.agreed_monthly_price)}</Row>
          <Row label="Harga tahunan disepakati">
            {sub.agreed_annual_price == null ? "Belum ada" : formatRupiah(sub.agreed_annual_price)}
          </Row>
          <Row label="Biaya setup disepakati">{formatRupiah(sub.agreed_setup_price ?? 0)}</Row>
        </>
      )}
      <Row label="Fee mall">{feeText(sub, plan)}</Row>
    </dl>
  );
}

/** The setup actions the API would take now: none for an API without setup. */
function setupActions(sub: Subscription | null | undefined) {
  const state = sub?.setup_state;
  if (!state || sub.status === "cancelled") return { bill: false, open: false };
  const preparing = sub.status === "setup";
  // Free setup can still have extras to bill, but only while the shop is being prepared.
  return { bill: state === "none" || (state === "waived" && preparing), open: preparing };
}

/**
 * The operator's view of a shop's plan: bill its setup and open it, change the plan, activate a
 * trial, cancel, set the fee override.
 */
export function SubscriptionCard({ shop }: { shop: PlatformShop }) {
  const shopId = shop.id;
  const canBill = useCan("platform.billing:manage");
  const canOpenShop = useCan("platform.shop:manage");
  const { data: sub, isLoading, isError: failed } = useSubscription(shopId);
  // A failed background reload keeps what is on screen (null data = no subscription).
  const isError = failed && sub === undefined;
  const plans = usePlans();
  const change = useChangeSubscription(shopId);
  const { modal, openModal, closeModal } = useModalParam(MODES);
  const plan = plans.data?.find((p) => p.code === sub?.plan_code);
  const live = sub && sub.status !== "cancelled";
  const setup = setupActions(sub);

  const run = (body: Parameters<typeof change.mutate>[0], done: string) =>
    change.mutate(body, {
      onSuccess: () => {
        toast.success(done);
        if (modal) closeModal();
      },
    });

  let body: ReactNode;
  if (isLoading) body = <Skeleton className="h-32 rounded-xl" />;
  else if (isError) body = <p className="text-sm text-destructive">Gagal memuat langganan</p>;
  else if (!sub) body = <p className="text-sm text-muted-foreground">Belum ada langganan</p>;
  else body = <SubscriptionLines sub={sub} plan={plan} canBill={canBill} />;

  return (
    <SettingsCard id="shop-subscription" title="Langganan">
      <div className="space-y-4">
        {body}
        {!isLoading && !isError && (
          <div className="flex flex-wrap gap-2">
            {setup.open && canOpenShop && (
              <Button className="min-h-10" onClick={() => openModal("open")}>
                Buka toko
              </Button>
            )}
            {setup.bill && canBill && (
              <Button variant="outline" className="min-h-10" onClick={() => openModal("setup")}>
                Buat tagihan setup
              </Button>
            )}
            <Button
              variant={sub?.status === "setup" ? "outline" : "default"}
              className="min-h-10"
              onClick={() => openModal("plan")}
            >
              {live ? "Ganti paket" : "Mulai langganan"}
            </Button>
            {sub && (sub.status === "trial" || sub.status === "past_due") && (
              <Button
                variant="outline"
                className="min-h-10"
                disabled={change.isPending}
                onClick={() => run({ status: "active" }, "Langganan diaktifkan")}
              >
                Aktifkan
              </Button>
            )}
            {live && (
              <Button variant="outline" className="min-h-10" onClick={() => openModal("fee")}>
                Ubah fee mall
              </Button>
            )}
            {live && (
              <Button variant="outline" className="min-h-10" onClick={() => openModal("cancel")}>
                Batalkan langganan
              </Button>
            )}
          </div>
        )}
      </div>
      <ChangePlanModal
        shopId={shopId}
        open={modal?.mode === "plan"}
        onClose={closeModal}
        current={live ? sub : null}
        plans={plans.data ?? NO_PLANS}
        last={sub ?? null}
      />
      {live && canBill && (
        <SetupInvoiceModal
          shopId={shopId}
          open={modal?.mode === "setup"}
          onClose={closeModal}
          sub={sub}
          plan={plan}
        />
      )}
      {/* Stays mounted when the subscription goes away, to say why the dialog did. */}
      {canOpenShop && (
        <OpenShopModal
          shop={shop}
          sub={sub ?? null}
          requested={modal?.mode === "open"}
          onClose={closeModal}
        />
      )}
      {live && (
        <FeeOverrideModal
          open={modal?.mode === "fee"}
          onClose={closeModal}
          sub={sub}
          plan={plan}
          saving={change.isPending}
          onSave={(override) => run({ mall_fee_bps_override: override }, "Fee mall disimpan")}
        />
      )}
      <DynamicModal
        open={modal?.mode === "cancel" && Boolean(live)}
        onOpenChange={(open) => !open && closeModal()}
        title="Batalkan langganan?"
        description="Paket toko berhenti dan toko tidak tampil di mall. Tagihan yang sudah terbit tetap berlaku."
        confirmLabel="Batalkan langganan"
        cancelLabel="Kembali"
        variant="danger"
        loading={change.isPending}
        onConfirm={() => run({ status: "cancelled" }, "Langganan dibatalkan")}
      />
    </SettingsCard>
  );
}

"use client";

import type { FreezeReason } from "@mono/commerce";
import { Button, InfoNote, Skeleton, StatusLabel } from "@mono/ui";
import { useState } from "react";
import { SettingsCard } from "@/features/shop/components/settings-card";
import { formatDate, formatDateTime } from "@/lib/format";
import { PLATFORM_TIMEZONE } from "@/lib/timezone";
import { useProtection, useSetProtection } from "../hooks/use-protection";
import type { Protection, ProtectionAction } from "../protection-schema";
import { ProtectionActionModal } from "./protection-action-modal";

const FREEZE_REASON: Record<FreezeReason, string> = {
  missed_deadlines: "Terlalu banyak pesanan telat dikirim",
  refund_failed: "Dana pembeli gagal dikembalikan",
  operator: "Dihentikan oleh operator",
};

const ACTION_LABEL: Record<ProtectionAction, string> = {
  graduate: "Luluskan",
  trial: "Kembalikan ke masa awal",
  freeze: "Bekukan",
  unfreeze: "Buka lagi",
};

const ACTION_COPY: Record<ProtectionAction, { title: string; description: string }> = {
  graduate: {
    title: "Luluskan toko dari masa awal?",
    description: "Aturan masa awal tidak berlaku lagi untuk toko ini.",
  },
  trial: {
    title: "Kembalikan toko ke masa awal?",
    description: "Aturan masa awal berlaku lagi untuk toko ini.",
  },
  freeze: {
    title: "Bekukan toko?",
    description: "Toko berhenti menerima pesanan baru sampai dibuka lagi.",
  },
  unfreeze: {
    title: "Buka toko lagi?",
    description: "Toko kembali menerima pesanan.",
  },
};

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid min-w-0 gap-1 py-2 sm:grid-cols-[12rem_1fr] sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm break-words">{children}</dd>
    </div>
  );
}

/** A graduated shop is not asked for the consent, so a missing one is no warning there. */
function consentState(view: Protection): {
  tone: "success" | "warning" | "default";
  label: string;
} {
  if (view.consent.current) return { tone: "success", label: "Berlaku" };
  if (!view.in_trial) return { tone: "default", label: "Tidak diperlukan" };
  return { tone: "warning", label: "Belum berlaku" };
}

function Lines({ view }: { view: Protection }) {
  const { refunds, frozen, quota_problem: quota } = view;
  const { tone: consentTone, label: consentLabel } = consentState(view);
  return (
    <dl className="divide-y">
      <Row label="Masa">
        {view.in_trial ? (
          <StatusLabel tone="warning">Masa awal</StatusLabel>
        ) : (
          <span className="inline-flex flex-wrap items-center gap-2">
            <StatusLabel tone="success">Lulus</StatusLabel>
            {view.trial_graduated_at && (
              <span>{formatDate(view.trial_graduated_at, PLATFORM_TIMEZONE)}</span>
            )}
          </span>
        )}
      </Row>
      <Row label="Pesanan sampai">{view.delivered_count}</Row>
      <Row label="Keterlambatan 30 hari">{view.missed_deadlines_30d}</Row>
      <Row label="Refund">
        {refunds.requested} diminta · {refunds.succeeded} berhasil · {refunds.failed} gagal ·{" "}
        {refunds.manual} manual
      </Row>
      <Row label="Pembekuan">
        {frozen ? (
          <span className="space-y-1">
            <StatusLabel tone="danger">Dibekukan</StatusLabel>
            <span className="block">{FREEZE_REASON[frozen.reason]}</span>
            <span className="block text-muted-foreground">
              Sejak {formatDateTime(frozen.at, PLATFORM_TIMEZONE)}
            </span>
          </span>
        ) : (
          "Tidak dibekukan"
        )}
      </Row>
      <Row label="Persetujuan refund">
        <span className="space-y-1">
          <StatusLabel tone={consentTone}>{consentLabel}</StatusLabel>
          <span className="block text-muted-foreground">
            Versi terbaru {view.consent.latest_version}
          </span>
        </span>
      </Row>
      {quota && (
        <Row label="Kuota Biteship">
          Habis sejak {formatDateTime(quota.since, PLATFORM_TIMEZONE)}
        </Row>
      )}
    </dl>
  );
}

function ConsentHistory({ consent }: { consent: Protection["consent"] }) {
  if (consent.history.length === 0)
    return <p className="text-sm text-muted-foreground">Belum ada persetujuan</p>;
  return (
    <ul className="space-y-3">
      {consent.history.map((h) => (
        <li key={`${h.version}-${h.accepted_at}`} className="min-w-0 space-y-0.5 text-sm">
          <p className="font-medium break-words">Versi {h.version}</p>
          <p className="text-xs text-muted-foreground">
            Disetujui {h.accepted_by_name} · {formatDateTime(h.accepted_at, PLATFORM_TIMEZONE)}
          </p>
          {h.withdrawn_at && (
            <p className="text-xs text-muted-foreground">
              Ditarik {h.withdrawn_by_name} · {formatDateTime(h.withdrawn_at, PLATFORM_TIMEZONE)}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

function History({ events }: { events: Protection["events"] }) {
  if (events.length === 0)
    return <p className="text-sm text-muted-foreground">Belum ada riwayat</p>;
  return (
    <ul className="space-y-3">
      {events.map((e) => (
        <li key={`${e.created_at}-${e.action}`} className="min-w-0 space-y-0.5 text-sm">
          <p className="font-medium break-words">
            {ACTION_LABEL[e.action as ProtectionAction] ?? e.action}
            {e.reason && ` · ${FREEZE_REASON[e.reason as FreezeReason] ?? e.reason}`}
          </p>
          {e.note && <p className="break-words">{e.note}</p>}
          <p className="text-xs text-muted-foreground">
            {e.actor} · {formatDateTime(e.created_at, PLATFORM_TIMEZONE)}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** An operator's view of one shop's buyer protection, with the actions that change it. */
export function ProtectionCard({ shopId }: { shopId: string }) {
  const { data, isLoading, isError, refetch } = useProtection(shopId);
  const set = useSetProtection(shopId);
  const [action, setAction] = useState<ProtectionAction | null>(null);

  let body: React.ReactNode;
  if (isLoading) {
    body = (
      <div data-testid="protection-skeleton" className="space-y-3">
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
    );
  } else if (isError || !data) {
    body = (
      <InfoNote
        type="error"
        title="Gagal memuat perlindungan pembeli"
        description={
          <Button variant="outline" className="min-h-10" onClick={() => refetch()}>
            Coba lagi
          </Button>
        }
      />
    );
  } else {
    const actions: ProtectionAction[] = [
      data.in_trial ? "graduate" : "trial",
      data.frozen ? "unfreeze" : "freeze",
    ];
    body = (
      <div className="min-w-0 space-y-4">
        <Lines view={data} />
        <div className="flex flex-wrap gap-2">
          {actions.map((a) => (
            <Button
              key={a}
              type="button"
              variant={a === "freeze" ? "destructive" : "outline"}
              className="min-h-10"
              onClick={() => setAction(a)}
            >
              {ACTION_LABEL[a]}
            </Button>
          ))}
        </div>
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Riwayat persetujuan</h3>
          <ConsentHistory consent={data.consent} />
        </div>
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Riwayat</h3>
          <History events={data.events} />
        </div>
      </div>
    );
  }

  const copy = action ? ACTION_COPY[action] : null;
  return (
    <SettingsCard
      id="protection-title"
      title="Perlindungan pembeli"
      description="Masa awal, pembekuan, dan refund toko ini."
    >
      {body}
      <ProtectionActionModal
        open={action !== null}
        onClose={() => setAction(null)}
        title={copy?.title ?? ""}
        description={copy?.description ?? ""}
        danger={action === "freeze"}
        saving={set.isPending}
        onSave={(note) =>
          action && set.mutate({ action, note }, { onSuccess: () => setAction(null) })
        }
      />
    </SettingsCard>
  );
}

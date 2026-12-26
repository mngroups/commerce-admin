"use client";

import { ApiError } from "@mono/auth";
import { Button, DynamicModal } from "@mono/ui";
import type { ReactNode } from "react";

import { MutationError } from "@/features/platform-shops/components/mutation-error";

import { type ChangeGroup, changeLines } from "../changes";
import { beforeOf, lowersLimit } from "../form";
import type { PlanValues, PlanView } from "../schema";
import { ChangeList } from "./change-list";

const GROUPS: { group: ChangeGroup; title: string }[] = [
  { group: "price", title: "Harga" },
  { group: "shops", title: "Batas, fitur, dan fee mall" },
  { group: "sale", title: "Penjualan" },
];

/** What saving will change and whom it reaches. */
export function ReviewChangesModal({
  open,
  onClose,
  onConfirm,
  onReload,
  plan,
  shopCount,
  reloadFailed,
  patch,
  badgeFrom,
  saving,
  error,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  onReload: () => void;
  plan: PlanView;
  /** The shops on the plan now. */
  shopCount: number;
  reloadFailed: boolean;
  patch: PlanValues;
  /** The plan that now holds the badge, when this save takes it. */
  badgeFrom: string | undefined;
  saving: boolean;
  error: unknown;
}) {
  const lines = changeLines(beforeOf(plan, patch), patch);
  const stale = error instanceof ApiError && error.status === 409;

  // They follow the cheapest plan on sale, which these changes can alter.
  const reachesUnsubscribed =
    patch.limits !== undefined || patch.monthly_price !== undefined || patch.active !== undefined;

  const notes: Record<ChangeGroup, ReactNode[]> = {
    price: ["Hanya langganan baru"],
    shops: [
      `Berlaku untuk ${shopCount} toko`,
      patch.mall_fee_bps !== undefined && "Toko yang punya fee mall sendiri tetap memakai fee-nya.",
      lowersLimit(plan, patch) &&
        "Produk dan staf yang sudah ada tetap; hanya penambahan baru yang diblokir.",
    ],
    sale: [
      patch.active === false && "Toko yang sudah ada tetap memakai paket ini.",
      patch.active === false && "Kartu paket ini hilang dari situs dalam sekitar satu jam.",
      patch.recommended && badgeFrom && `Tanda “Direkomendasikan” pindah dari ${badgeFrom}.`,
    ],
  };

  return (
    <DynamicModal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title="Tinjau perubahan"
      description={plan.name}
      confirmLabel="Simpan"
      cancelLabel="Batal"
      onConfirm={onConfirm}
      confirmDisabled={stale}
      loading={saving}
    >
      <div className="space-y-5">
        {GROUPS.map(({ group, title }) => {
          const own = lines.filter((line) => line.group === group);
          if (own.length === 0) return null;
          return (
            <section key={group} className="space-y-1">
              <h3 className="text-sm font-semibold">{title}</h3>
              {notes[group].filter(Boolean).map((note) => (
                <p key={String(note)} className="text-sm text-muted-foreground">
                  {note}
                </p>
              ))}
              <ChangeList lines={own} />
            </section>
          );
        })}
        {reachesUnsubscribed && (
          <p className="text-sm text-muted-foreground">
            Toko tanpa langganan mengikuti batas dan fitur paket dijual yang termurah, dan tidak
            termasuk hitungan toko di sini.
          </p>
        )}
        <MutationError error={error} />
        {stale && (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">Isian yang Anda ubah tetap ada.</p>
            {reloadFailed && (
              <p role="alert" className="text-sm text-destructive">
                Gagal memuat ulang. Coba lagi.
              </p>
            )}
            <Button type="button" variant="outline" className="min-h-10" onClick={onReload}>
              Muat ulang
            </Button>
          </div>
        )}
      </div>
    </DynamicModal>
  );
}

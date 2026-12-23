"use client";

import { Can } from "@mono/auth/react";
import { REFUND_CONSENT_VERSION } from "@mono/commerce";
import { Button, Checkbox, DynamicModal, InfoNote, Label, Skeleton } from "@mono/ui";
import { useEffect, useId, useRef, useState } from "react";

import { ListError } from "@/components/list-states";
import { LocalDate } from "@/components/local-time";
import { toast } from "@/lib/toast";

import {
  useAcceptRefundConsent,
  useRefundConsent,
  useWithdrawRefundConsent,
} from "../hooks/use-refund-consent";
import type { RefundConsentView } from "../schema";
import { ConsentText } from "./consent-text";
import { SettingsCard } from "./settings-card";

export const REFUND_CONSENT_ANCHOR = "refund-consent";

const WITHDRAW_COPY =
  "Setelah ditarik, toko hanya menerima bayar di tempat (COD). Pesanan yang sudah dibayar tetap dikembalikan dananya jika terlambat dikirim.";

/** Reading the text and ticking the box are what turn Setujui on. */
function AcceptForm({ onAccepted }: { onAccepted?: () => void }) {
  const uid = useId();
  const [checked, setChecked] = useState(false);
  const accept = useAcceptRefundConsent();
  return (
    <div className="min-w-0 space-y-4">
      <div className="max-h-96 overflow-y-auto rounded-md border bg-muted/30 p-4">
        <ConsentText />
      </div>
      <div className="flex min-h-10 items-start gap-2">
        <Checkbox
          id={uid}
          className="mt-0.5"
          checked={checked}
          onCheckedChange={(on) => setChecked(on === true)}
        />
        <Label htmlFor={uid} className="flex-1 py-1 leading-snug">
          Saya sudah membaca dan menyetujui persetujuan ini
        </Label>
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          className="min-h-10"
          disabled={!checked || accept.isPending}
          onClick={() =>
            accept.mutate(REFUND_CONSENT_VERSION, {
              onSuccess: () => {
                toast.success("Persetujuan disimpan");
                onAccepted?.();
              },
            })
          }
        >
          Setujui
        </Button>
      </div>
    </div>
  );
}

function Standing({
  view,
}: {
  view: RefundConsentView & { consent: NonNullable<RefundConsentView["consent"]> };
}) {
  const [reading, setReading] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const withdraw = useWithdrawRefundConsent();
  const { consent } = view;
  return (
    <div className="min-w-0 space-y-4">
      <p className="text-sm">
        Disetujui oleh {consent.accepted_by_name} pada <LocalDate iso={consent.accepted_at} />{" "}
        (versi {consent.version})
      </p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          className="min-h-10"
          onClick={() => setReading(true)}
        >
          Lihat isi persetujuan
        </Button>
        <Button
          type="button"
          variant="outline"
          className="min-h-10"
          onClick={() => setWithdrawing(true)}
        >
          Tarik persetujuan
        </Button>
      </div>
      <DynamicModal
        open={reading}
        onOpenChange={setReading}
        title="Persetujuan pengembalian dana otomatis"
        footer={
          <Button
            type="button"
            className="min-h-10"
            data-testid="consent-close"
            onClick={() => setReading(false)}
          >
            Tutup
          </Button>
        }
      >
        <ConsentText />
      </DynamicModal>
      <DynamicModal
        open={withdrawing}
        onOpenChange={setWithdrawing}
        title="Tarik persetujuan?"
        description={WITHDRAW_COPY}
        confirmLabel="Tarik persetujuan"
        cancelLabel="Batal"
        variant="danger"
        loading={withdraw.isPending}
        onConfirm={() =>
          withdraw.mutate(undefined, {
            onSuccess: () => toast.success("Persetujuan ditarik"),
            onSettled: () => setWithdrawing(false),
          })
        }
      />
    </div>
  );
}

function ConsentBody({ view }: { view: RefundConsentView }) {
  const { consent } = view;
  if (!consent) return <AcceptForm />;
  return (
    <div className="min-w-0 space-y-4">
      <Standing view={{ ...view, consent }} />
      {!view.current && (
        <div className="space-y-4">
          <InfoNote
            type="info"
            title="Ada versi baru persetujuan"
            description="Baca isi yang baru, lalu setujui untuk memperbarui persetujuan Anda."
          />
          <AcceptForm />
        </div>
      )}
    </div>
  );
}

function ConsentCard() {
  const { data, isLoading, isError, refetch } = useRefundConsent();
  const ref = useRef<HTMLDivElement>(null);
  const ready = Boolean(data?.required);

  // A link to `#refund-consent` lands here once the card has rendered.
  useEffect(() => {
    if (ready && window.location.hash === `#${REFUND_CONSENT_ANCHOR}`)
      ref.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  }, [ready]);

  if (!isLoading && !isError && data && !data.required) return null;
  let body: React.ReactNode;
  if (isLoading)
    body = <Skeleton data-testid="refund-consent-skeleton" className="h-40 rounded-xl" />;
  else if (isError || !data)
    body = <ListError message="Gagal memuat persetujuan" onRetry={() => refetch()} />;
  else body = <ConsentBody view={data} />;

  return (
    <div ref={ref} id={REFUND_CONSENT_ANCHOR} className="scroll-mt-4">
      <SettingsCard
        id="refund-consent-title"
        title="Persetujuan pengembalian dana"
        description="Toko di masa awal perlu menyetujui pengembalian dana otomatis sebelum menerima pembayaran online."
      >
        {body}
      </SettingsCard>
    </div>
  );
}

/** Refund consent for a shop in its masa awal; hidden for graduated shops and staff without the permission. */
export function RefundConsentCard() {
  return (
    <Can perm="shop.settings:manage">
      <ConsentCard />
    </Can>
  );
}

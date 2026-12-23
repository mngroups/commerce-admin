"use client";

import { Button, DynamicModal } from "@mono/ui";
import { useState } from "react";

import { formatDateTime } from "@/lib/format";
import { formatRupiah } from "@/lib/money";
import { refundFailureLabel } from "@/lib/refund-failure";
import { PLATFORM_TIMEZONE } from "@/lib/timezone";

import { useRetryRefund, useSettleRefund } from "../hooks/use-protection";
import type { ShopRefund } from "../protection-schema";
import { ProtectionActionModal } from "./protection-action-modal";
import { REFUND_LABEL } from "./refund-labels";

function Line({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 justify-between gap-3 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right break-words">{children}</dd>
    </div>
  );
}

/** One refund: what happened to it, and for a failed or manual one the two ways to finish it. */
export function RefundDetailModal({
  shopId,
  refund,
  onClose,
}: {
  shopId: string;
  refund: ShopRefund | null;
  onClose: () => void;
}) {
  const retry = useRetryRefund(shopId);
  const settle = useSettleRefund(shopId);
  const [settling, setSettling] = useState(false);
  const open = refund !== null;
  const actionable = refund?.status === "failed" || refund?.status === "manual";

  const close = () => {
    setSettling(false);
    onClose();
  };
  return (
    <>
      <DynamicModal
        open={open && !settling}
        onOpenChange={(next) => !next && close()}
        title={refund ? `Refund pesanan ${refund.order_number}` : ""}
        description={refund ? REFUND_LABEL[refund.status] : ""}
        footer={
          <div className="flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
            {actionable && (
              <>
                {/* Xendit has no refund API yet: a retry always refuses, so only settling is left. */}
                {refund?.provider !== "xendit" && (
                  <Button
                    type="button"
                    className="min-h-10"
                    disabled={retry.isPending}
                    onClick={() => refund && retry.mutate(refund.id, { onSuccess: close })}
                  >
                    Coba refund lagi
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-10"
                  onClick={() => setSettling(true)}
                >
                  Sudah dikembalikan di luar Omza
                </Button>
              </>
            )}
            <Button type="button" variant="outline" className="min-h-10" onClick={close}>
              Tutup
            </Button>
          </div>
        }
      >
        {refund && (
          <dl className="space-y-2">
            <Line label="Jumlah">{formatRupiah(refund.amount)}</Line>
            <Line label="Lewat">{refund.provider}</Line>
            <Line label="Diminta">{formatDateTime(refund.created_at, PLATFORM_TIMEZONE)}</Line>
            {refund.settled_at && (
              <Line label="Selesai">{formatDateTime(refund.settled_at, PLATFORM_TIMEZONE)}</Line>
            )}
            {refund.failure && <Line label="Kegagalan">{refundFailureLabel(refund.failure)}</Line>}
          </dl>
        )}
      </DynamicModal>
      <ProtectionActionModal
        open={open && settling}
        onClose={() => setSettling(false)}
        title="Sudah dikembalikan di luar Omza?"
        description="Catat bahwa seller sudah mengembalikan dana ke pembeli. Omza tidak mengirim refund lagi. Catatan wajib diisi dan disimpan sebagai bukti."
        saving={settle.isPending}
        onSave={(note) =>
          refund && settle.mutate({ refundId: refund.id, note }, { onSuccess: close })
        }
      />
    </>
  );
}

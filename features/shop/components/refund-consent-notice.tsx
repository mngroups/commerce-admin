"use client";

import { useCan } from "@mono/auth/react";
import { InfoNote } from "@mono/ui";
import Link from "next/link";
import { usePaymentAccount } from "../hooks/use-payment-account";
import { useRefundConsent } from "../hooks/use-refund-consent";
import { REFUND_CONSENT_ANCHOR } from "./refund-consent-card";

function Notice() {
  const consent = useRefundConsent();
  const payment = usePaymentAccount();
  const view = consent.data;
  if (!view?.required || view.consent !== null || !payment.data?.available || !payment.data.account)
    return null;
  return (
    <InfoNote
      type="warning"
      title="Pembayaran online belum aktif. Setujui pengembalian dana otomatis di Pengaturan."
      description={
        <Link href={`/pengaturan#${REFUND_CONSENT_ANCHOR}`} className="font-medium underline">
          Buka Pengaturan
        </Link>
      }
    />
  );
}

/** Dashboard notice: a trial shop with a gateway but no consent cannot take online payments yet. */
export function RefundConsentNotice() {
  return useCan("shop.settings:manage") ? <Notice /> : null;
}

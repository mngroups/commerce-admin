"use client";

import { useCan } from "@mono/auth/react";
import { InfoNote } from "@mono/ui";
import Link from "next/link";
import { usePaymentAccount } from "../hooks/use-payment-account";
import { useRefundConsent } from "../hooks/use-refund-consent";
import { SETTINGS_PAGES } from "../settings-links";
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
      title="Pembayaran online belum aktif. Setujui pengembalian dana otomatis di Pengaturan Pembayaran."
      description={
        <Link
          href={`${SETTINGS_PAGES.payment}#${REFUND_CONSENT_ANCHOR}`}
          className="font-medium underline"
        >
          Buka Pembayaran
        </Link>
      }
    />
  );
}

/** Dashboard notice: a trial shop with a gateway but no consent cannot take online payments yet. */
export function RefundConsentNotice() {
  return useCan("shop.settings:manage") ? <Notice /> : null;
}

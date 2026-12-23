"use client";

import { useCan } from "@mono/auth/react";
import { InfoNote } from "@mono/ui";

import { usePaymentAccount } from "../hooks/use-payment-account";
import { useRefundConsent } from "../hooks/use-refund-consent";
import { useShippingAccount } from "../hooks/use-shipping-account";

function Warning() {
  const consent = useRefundConsent().data;
  const payment = usePaymentAccount().data;
  const shipping = useShippingAccount().data;
  // Wait for all three answers; a shop that is not in its masa awal never needs this.
  if (!consent?.required || !payment || !shipping) return null;
  const online = payment.available && payment.account !== null && consent.consent !== null;
  const cod = shipping.available && shipping.settings.account?.cod.enabled === true;
  if (online || cod) return null;
  return (
    <InfoNote
      type="warning"
      title="Toko belum bisa menerima pesanan"
      description="Pembayaran online belum aktif dan COD mati. Nyalakan COD, atau hubungkan payment gateway dan setujui pengembalian dana."
    />
  );
}

/**
 * A shop in its masa awal takes online payment only with a gateway and a refund consent. Without
 * both and with COD off, checkout refuses every order, so say so where it can be fixed.
 */
export function CodOnlyWarning() {
  return useCan("shop.settings:manage") ? <Warning /> : null;
}

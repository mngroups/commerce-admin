"use client";

import { useCan } from "@mono/auth/react";
import { Button, InfoNote } from "@mono/ui";
import Link from "next/link";

import { usePaymentAccount } from "../hooks/use-payment-account";
import { SETTINGS_PAGES } from "../settings-links";

function Note({ linkToPayment }: { linkToPayment: boolean }) {
  const state = usePaymentAccount().data;
  const account = state?.available ? state.account : null;
  if (account?.provider !== "midtrans" || account.client_key !== null) return null;
  return (
    <div className="min-w-0 space-y-2">
      <InfoNote
        type="warning"
        title="Pembeli masih membayar di halaman Midtrans"
        description="Tambahkan Client Key agar pembeli membayar lewat popup tanpa meninggalkan toko. Hubungkan ulang Midtrans di Pengaturan → Pembayaran."
      />
      {linkToPayment && (
        <Button asChild variant="outline" className="min-h-10">
          <Link href={SETTINGS_PAGES.payment}>Buka Pembayaran</Link>
        </Button>
      )}
    </div>
  );
}

/**
 * A Midtrans account connected before the Client Key was required: checkout still works on
 * Midtrans' own page, so this asks for the key instead of blocking anything.
 */
export function ClientKeyNote({ linkToPayment = false }: { linkToPayment?: boolean }) {
  return useCan("shop.settings:manage") ? <Note linkToPayment={linkToPayment} /> : null;
}

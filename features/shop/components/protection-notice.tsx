"use client";

import type { FreezeReason } from "@mono/commerce";
import { InfoNote } from "@mono/ui";

import type { ShopSettings } from "../schema";

const FREEZE_COPY: Record<FreezeReason, string> = {
  missed_deadlines:
    "Terlalu banyak pesanan yang telat dikirim, jadi toko dihentikan sementara. Pesanan yang telat dibatalkan dan dananya dikembalikan ke pembeli.",
  refund_failed:
    "Dana pembeli gagal dikembalikan, jadi toko dihentikan sementara. Kembalikan dana pembeli sendiri, lalu hubungi tim Omza.",
  operator: "Tim Omza menghentikan penerimaan pesanan toko ini.",
};

const TRIAL_RULES = [
  "Pengiriman wajib lewat kurir Biteship.",
  "Transfer manual tidak ditawarkan ke pembeli.",
  "Kirim dalam 3 hari atau pesanan dibatalkan dan dana dikembalikan otomatis.",
  "Tanpa payment gateway yang terhubung dan persetujuan pengembalian dana, pembeli hanya bisa bayar di tempat (COD). Kalau COD juga mati, toko belum bisa menerima pesanan.",
  "Toko lulus setelah 20 pesanan sampai ke pembeli.",
];

/**
 * Buyer protection as the seller sees it: a frozen shop says why and who to ask; a shop in its
 * masa awal lists the rules it works under. A graduated shop shows nothing.
 */
export function ProtectionNotice({
  settings,
}: {
  settings: Pick<ShopSettings, "in_trial" | "orders_frozen">;
}) {
  const { orders_frozen: frozen, in_trial: inTrial } = settings;
  if (frozen) {
    return (
      <InfoNote
        type="error"
        title="Toko sedang tidak menerima pesanan"
        description={
          <span className="block space-y-1">
            <span className="block">{FREEZE_COPY[frozen.reason]}</span>
            <span className="block font-medium">Hubungi tim Omza untuk membuka toko lagi</span>
          </span>
        }
      />
    );
  }
  if (!inTrial) return null;
  return (
    <InfoNote
      type="info"
      title="Toko di masa awal"
      description={
        <ul className="list-disc space-y-1 pl-5">
          {TRIAL_RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      }
    />
  );
}

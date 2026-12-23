import { Can } from "@mono/auth/react";
import { Badge, InfoNote } from "@mono/ui";

import { QuotaProblem } from "@/features/shop/components/biteship-quota";
import { useShippingAccount } from "@/features/shop/hooks/use-shipping-account";
import { BITESHIP_DASHBOARD } from "@/features/shop/schema";
import { formatRupiah } from "@/lib/money";

import type { OrderCourier } from "../schema";

const STATUS_LABEL: Record<OrderCourier["status"], string> = {
  booking: "Menunggu jawaban Biteship",
  pending: "Menunggu dijemput",
  picked_up: "Sudah dijemput",
  in_transit: "Dalam perjalanan",
  delivered: "Sampai ke pembeli",
  returning: "Dalam perjalanan kembali ke toko",
  returned: "Sudah kembali ke toko",
  failed: "Gagal",
};

const NO_PICKUP = "Kurir tidak bisa menjemput. Pesan kurir lain.";
/** Why a courier failed and what to do; the first five are commerce-api's `BOOK_MESSAGES`. */
const FAILURE_COPY: Record<string, string> = {
  balance: "Saldo Biteship tidak cukup. Isi saldo dulu, lalu coba lagi.",
  limit: "Batas pesanan bulanan Biteship sudah habis. Naikkan paket Biteship.",
  plan: "Fitur ini belum ada di paket Biteship toko.",
  key: "Kunci Biteship ditolak. Hubungkan ulang di Pengaturan.",
  unavailable:
    "Biteship menolak layanan ini. Pilih layanan lain, atau pastikan Order API sudah aktif di akun Biteship toko.",
  unanswered: "Biteship tidak menjawab. Cek dasbor Biteship sebelum memesan kurir lain.",
  cancelled: "Kurir dibatalkan. Pesan kurir lain atau isi resi manual.",
  rejected: NO_PICKUP,
  courier_not_found: NO_PICKUP,
  disposed: "Paket dimusnahkan oleh kurir. Hubungi Biteship.",
};
/** Failures the seller solves in Biteship's own dashboard. */
const IN_DASHBOARD = new Set(["balance", "limit", "plan", "unavailable", "unanswered", "disposed"]);

export function DashboardLink({ failure }: { failure: string | null | undefined }) {
  if (!failure || !IN_DASHBOARD.has(failure)) return null;
  return (
    <a
      href={BITESHIP_DASHBOARD}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-block py-2 font-medium underline underline-offset-2"
    >
      Buka dasbor Biteship
    </a>
  );
}

/** The shop's Biteship order quota ran out: the same notice and "Periksa lagi" as in Pengaturan. */
function ShopQuotaProblem() {
  const { data } = useShippingAccount();
  const problem = data?.available === true ? (data.settings.account?.quota?.problem ?? null) : null;
  return problem && <QuotaProblem problem={problem} />;
}

/** Where the order's courier stands, what it costs and where to follow it. */
export function CourierPanel({ courier }: { courier: OrderCourier }) {
  const { status, cost, failure, tracking_url } = courier;
  const rows = [
    ["Status", STATUS_LABEL[status]],
    ["Layanan", `${courier.courier_code} ${courier.service_code}`.toUpperCase()],
    // 0 until Biteship has answered.
    ...(cost > 0 ? [["Biaya kurir", formatRupiah(cost)]] : []),
  ];
  return (
    <div className="min-w-0 space-y-3">
      {courier.mode === "sandbox" && <Badge variant="secondary">Mode uji coba</Badge>}
      <dl className="space-y-2">
        {rows.map(([label, value]) => (
          <div key={label} className="flex min-w-0 justify-between gap-3 text-sm">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="min-w-0 text-right break-words">{value}</dd>
          </div>
        ))}
      </dl>
      {status === "booking" && (
        <InfoNote
          type="warning"
          description={
            <>
              <p>
                Jawaban Biteship belum diterima, jadi kurir ini mungkin sudah terpesan. Cek di
                dasbor Biteship. Kalau ada, isi nomor pesanannya di sini. Kalau tidak ada, tekan
                Batalkan kurir setelah 10 menit, lalu pesan lagi.
              </p>
              <DashboardLink failure="unanswered" />
            </>
          }
        />
      )}
      {status === "failed" && (
        <InfoNote
          type="warning"
          description={
            <>
              <p>{FAILURE_COPY[failure ?? ""] ?? "Kurir gagal. Pesan kurir lain."}</p>
              <DashboardLink failure={failure} />
            </>
          }
        />
      )}
      {(failure === "limit" || status === "failed") && (
        <Can perm="shop.settings:manage">
          <ShopQuotaProblem />
        </Can>
      )}
      {tracking_url?.startsWith("https://") && status !== "failed" && (
        <a
          href={tracking_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-10 items-center text-sm font-medium underline underline-offset-2"
        >
          Lacak paket
        </a>
      )}
    </div>
  );
}

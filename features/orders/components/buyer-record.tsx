import type { Order } from "../schema";

type History = NonNullable<Order["buyer_history"]>;

/** "3 pesanan selesai, 1 ditolak": what this number did in the shop before. */
export const buyerRecord = (h: History) => `${h.completed} pesanan selesai, ${h.refused} ditolak`;

/** wa.me wants the number without "+" or a leading 0; null when it is not a phone number. */
export function whatsappUrl(phone: string | null): string | null {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length < 8) return null;
  const international = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${international}`;
}

/** The buyer's record and a WhatsApp link, shown before the seller accepts a COD order. */
export function BuyerRecord({ order }: { order: Order }) {
  if (!order.buyer_history) return null;
  const wa = whatsappUrl(order.buyer.phone);
  return (
    <div className="min-w-0 space-y-1 rounded-xl bg-muted/60 p-3">
      <p className="font-medium">{buyerRecord(order.buyer_history)}</p>
      <p className="text-xs text-muted-foreground">Riwayat nomor ini di toko Anda.</p>
      {wa && (
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-10 items-center font-medium underline underline-offset-2"
        >
          Hubungi lewat WhatsApp
        </a>
      )}
    </div>
  );
}

import { code128Widths } from "@/lib/code128";
import { formatRupiah } from "@/lib/money";

import type { OwnLabel } from "../schema";

/** The waybill as a Code 128 barcode; the number alone when it cannot be encoded. */
export function Barcode({ value }: { value: string }) {
  const widths = code128Widths(value);
  if (!widths) return null;
  const total = widths.reduce((a, b) => a + b, 0);
  let x = 0;
  const bars = widths.map((w, i) => {
    const at = x;
    x += w;
    return i % 2 === 0 ? <rect key={at} x={at} y={0} width={w} height={40} /> : null;
  });
  return (
    <svg
      role="img"
      aria-label={`Barcode ${value}`}
      viewBox={`0 0 ${total} 40`}
      preserveAspectRatio="none"
      className="h-16 w-full"
      shapeRendering="crispEdges"
    >
      {bars}
    </svg>
  );
}

function Party({ title, party }: { title: string; party: OwnLabel["sender"] }) {
  return (
    <section className="space-y-0.5 text-sm">
      <h2 className="text-xs font-semibold tracking-wide uppercase">{title}</h2>
      <p className="font-semibold">{party.name}</p>
      {party.phone && <p>{party.phone}</p>}
      <p>
        {party.address}
        {party.postal_code && ` ${party.postal_code}`}
      </p>
    </section>
  );
}

/**
 * A 10 × 15 cm shipping label printed by the admin itself, for a shop whose Biteship plan has
 * no label API (or a parcel sent by hand): what the courier needs to scan, pick up and deliver.
 */
export function ShippingLabelSheet({ label }: { label: OwnLabel }) {
  const weightKg = Math.max(label.weight_grams / 1000, 0.01).toLocaleString("id-ID", {
    maximumFractionDigits: 2,
  });
  return (
    <article className="label-sheet mx-auto w-[10cm] space-y-3 border border-black bg-white p-3 text-black">
      <header className="flex items-baseline justify-between gap-2 border-b border-black pb-2">
        <p className="text-base font-bold uppercase">
          {label.courier} {label.service}
        </p>
        <p className="text-xs">{label.order_number}</p>
      </header>
      <div className="space-y-1 text-center">
        <Barcode value={label.tracking_number} />
        <p className="font-mono text-sm font-semibold tracking-wider">{label.tracking_number}</p>
      </div>
      {label.cod_amount > 0 && (
        <p className="border border-black py-1 text-center text-base font-bold">
          COD {formatRupiah(label.cod_amount)}
        </p>
      )}
      <Party title="Penerima" party={label.receiver} />
      <Party title="Pengirim" party={label.sender} />
      <section className="space-y-0.5 border-t border-black pt-2 text-xs">
        <p className="font-semibold">Isi paket · {weightKg} kg</p>
        <ul>
          {label.items.map((item, i) => (
            <li key={i}>
              {item.qty} × {item.name}
            </li>
          ))}
        </ul>
        {label.note && <p>Catatan: {label.note}</p>}
      </section>
    </article>
  );
}

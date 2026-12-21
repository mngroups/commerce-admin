import { LocalDateTime } from "@/components/local-time";
import { ORDER_STATUS_LABEL } from "@/components/order-status-label";

import type { Order } from "../schema";

const SOURCE_LABEL: Record<Order["history"][number]["source"], string> = {
  seller: "Penjual",
  buyer: "Pembeli",
  system: "Sistem",
  channel: "Channel",
};

/** Status history, newest first. */
export function OrderTimeline({ history }: { history: Order["history"] }) {
  const entries = [...history].reverse();
  return (
    <ol className="min-w-0 space-y-4">
      {entries.map((h, i) => (
        <li key={i} className="relative min-w-0 border-l-2 border-border pl-4">
          <p className="text-sm font-medium">Menjadi {ORDER_STATUS_LABEL[h.to_status]}</p>
          {h.note && <p className="min-w-0 text-sm break-words">{h.note}</p>}
          <p className="text-xs text-muted-foreground">
            <span>{SOURCE_LABEL[h.source]}</span>
            {h.actor && <span className="break-all"> · {h.actor}</span>}
            <span>
              {" "}
              · <LocalDateTime iso={h.created_at} />
            </span>
          </p>
        </li>
      ))}
    </ol>
  );
}

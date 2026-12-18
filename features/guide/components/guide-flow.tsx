import { ArrowRight } from "lucide-react";

import { OrderStatusLabel } from "@/components/order-status-label";

import type { GuideFlow as Flow } from "../types";

/** A row of order statuses joined by arrows; wraps on narrow screens. */
export function GuideFlow({ flow }: { flow: Flow }) {
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium">{flow.title}</p>
      <ol aria-label={flow.title} className="flex flex-wrap items-center gap-x-1.5 gap-y-2">
        {flow.statuses.map((status, i) => (
          <li key={status} className="flex items-center gap-1.5">
            {i > 0 && (
              <ArrowRight aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
            )}
            <OrderStatusLabel status={status} />
          </li>
        ))}
      </ol>
    </div>
  );
}

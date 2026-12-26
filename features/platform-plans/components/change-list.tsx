import { ArrowRight } from "lucide-react";

import type { ChangeLine } from "../changes";

/** "Label: old → new", one row per changed value. */
export function ChangeList({ lines }: { lines: ChangeLine[] }) {
  return (
    <dl className="divide-y">
      {lines.map((line) => (
        <div key={line.key} className="grid min-w-0 gap-1 py-2 sm:grid-cols-2 sm:gap-4">
          <dt className="min-w-0 text-sm break-words text-muted-foreground">{line.label}</dt>
          <dd className="flex min-w-0 flex-wrap items-center gap-x-2 text-sm break-words">
            <span className="text-muted-foreground">{line.from}</span>
            <ArrowRight aria-label="menjadi" className="size-3.5 shrink-0" />
            <span className="font-medium">{line.to}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

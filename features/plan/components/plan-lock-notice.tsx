import { Lock } from "lucide-react";
import type { ReactNode } from "react";

/** Why part of a page is locked by the shop's plan, and which plan unlocks it. */
export function PlanLockNotice({ children }: { children: ReactNode }) {
  return (
    <div
      role="note"
      className="flex min-w-0 items-start gap-3 rounded-2xl border bg-muted/40 p-4 text-sm"
    >
      <Lock aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0 space-y-1 break-words">{children}</div>
    </div>
  );
}

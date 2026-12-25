import { cn } from "@mono/utils";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/** A dashboard number tile; with `href` the whole tile opens that page. */
export function KpiTile({
  id,
  label,
  value,
  icon: Icon,
  tone,
  href,
  children,
}: {
  id: string;
  label: string;
  /** Omitted when `children` carry the content (a breakdown). */
  value?: string;
  icon: LucideIcon;
  tone: string;
  href?: string;
  children?: ReactNode;
}) {
  const body = (
    <>
      <div className="flex items-center gap-2">
        <span className={cn("inline-flex size-8 items-center justify-center rounded-lg", tone)}>
          <Icon className="size-4" aria-hidden />
        </span>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
      {value !== undefined && (
        <p className="text-2xl font-semibold tracking-tight break-words tabular-nums md:text-3xl">
          {value}
        </p>
      )}
      {children}
    </>
  );
  return (
    <div data-testid={`tile-${id}`} className="min-w-0 rounded-2xl border bg-card shadow-xs">
      {href ? (
        <Link
          href={href}
          className="block h-full space-y-2 rounded-2xl p-4 transition-colors hover:bg-muted/50 md:p-5"
        >
          {body}
        </Link>
      ) : (
        <div className="space-y-2 p-4 md:p-5">{body}</div>
      )}
    </div>
  );
}

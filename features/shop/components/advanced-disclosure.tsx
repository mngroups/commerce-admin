"use client";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@mono/ui";
import { ChevronDown } from "lucide-react";
import { type ReactNode, useState } from "react";

/**
 * "Lanjutan": rarely touched, technical settings, closed until the seller opens it.
 * The content stays out of the DOM while closed, so a form field inside keeps its value
 * in react-hook-form (fields are not unregistered) but is not shown. `forceOpen` holds it
 * open while something inside needs the seller (e.g. a field with an error), so a hidden
 * error can never leave a save button disabled with no reason in sight.
 */
export function AdvancedDisclosure({
  label = "Lanjutan",
  hint,
  defaultOpen = false,
  forceOpen = false,
  children,
}: {
  label?: string;
  hint?: string;
  defaultOpen?: boolean;
  forceOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Collapsible
      open={open || forceOpen}
      onOpenChange={(next) => setOpen(next || forceOpen)}
      className="min-w-0 space-y-3"
    >
      <CollapsibleTrigger className="group flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border px-4 py-2 text-left hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
        <span className="min-w-0">
          <span className="block text-sm font-medium">{label}</span>
          {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
        </span>
        <ChevronDown
          aria-hidden
          className="size-4 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-180"
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="min-w-0 space-y-6">{children}</CollapsibleContent>
    </Collapsible>
  );
}

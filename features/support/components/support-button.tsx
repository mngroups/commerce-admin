"use client";

import { Button } from "@mono/ui";
import { LifeBuoy } from "lucide-react";
import { useState } from "react";

import type { SupportConfig } from "../message";
import { SupportDialog } from "./support-dialog";

/** "Bantuan" in the shell's top bar: the label on desktop, the icon alone on a phone. */
export function SupportButton({
  config,
  shopName,
  shopId,
  reporter,
}: {
  config: SupportConfig;
  shopName: string | null;
  shopId: string | null;
  reporter: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-label="Bantuan"
        className="min-h-9 gap-1.5"
        onClick={() => setOpen(true)}
      >
        <LifeBuoy className="size-4" aria-hidden />
        <span className="hidden md:inline">Bantuan</span>
      </Button>
      <SupportDialog
        config={config}
        open={open}
        onClose={() => setOpen(false)}
        shopName={shopName}
        shopId={shopId}
        reporter={reporter}
      />
    </>
  );
}

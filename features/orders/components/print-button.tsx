"use client";

import { Button } from "@mono/ui";
import { Printer } from "lucide-react";

/** Opens the browser's print dialog for the label on this page. */
export function PrintButton() {
  return (
    <Button type="button" className="min-h-10" onClick={() => window.print()}>
      <Printer />
      Cetak
    </Button>
  );
}

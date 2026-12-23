"use client";

import { Button } from "@mono/ui";
import { Copy } from "lucide-react";

import { toast } from "@/lib/toast";

import { AD_URL_TEMPLATE } from "../constants";

/** The URL parameters for Meta ads, with a button that copies them. */
export function UrlTemplate() {
  const copy = () =>
    navigator.clipboard.writeText(AD_URL_TEMPLATE).then(
      () => toast.success("Template disalin"),
      () => toast.error("Gagal menyalin template")
    );
  return (
    <div className="flex w-full min-w-0 flex-col items-center gap-3">
      <code className="max-w-full rounded-lg bg-muted px-3 py-2 text-left text-xs break-all">
        {AD_URL_TEMPLATE}
      </code>
      <Button type="button" variant="outline" className="min-h-10" onClick={copy}>
        <Copy aria-hidden />
        Salin template
      </Button>
    </div>
  );
}

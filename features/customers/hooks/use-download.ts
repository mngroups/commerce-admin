"use client";

import { useState } from "react";

import { toast } from "@/lib/toast";

/** `filename*=UTF-8''…` wins over `filename="…"`, as browsers do. */
export function filenameFrom(disposition: string | null): string | null {
  if (!disposition) return null;
  const extended = /filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i.exec(disposition);
  if (extended) {
    try {
      return decodeURIComponent(extended[1].trim().replace(/^"|"$/g, ""));
    } catch {
      // A malformed escape: fall back to the plain filename.
    }
  }
  const plain = /filename\s*=\s*"?([^";]+)"?/i.exec(disposition);
  return plain ? plain[1].trim() : null;
}

/**
 * Downloads a file from one of this app's route handlers. It fetches first, so a refusal
 * (expired session, no permission) becomes a toast instead of a saved error-text file.
 */
export function useDownload() {
  const [isDownloading, setDownloading] = useState(false);

  async function download(href: string, fallbackName: string) {
    setDownloading(true);
    try {
      const res = await fetch(href, { cache: "no-store" });
      if (!res.ok) {
        toast.error((await res.text()) || "Gagal mengunduh file");
        return;
      }
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = filenameFrom(res.headers.get("content-disposition")) ?? fallbackName;
      document.body.append(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Gagal mengunduh file");
    } finally {
      setDownloading(false);
    }
  }

  return { download, isDownloading };
}

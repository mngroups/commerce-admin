"use client";

import { useIsMobile } from "@mono/hooks";
import { Button, TabBar } from "@mono/ui";
import { Eye, RotateCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { usePreviewToken } from "../hooks/use-storefront";
import type { PreviewToken } from "../schema";

export type PreviewPaneProps = {
  /** The storefront origin to preview on; null when the store host isn't configured. */
  origin: string | null;
  /** Bumped by the page after each save, so the preview shows the new draft. */
  reloadKey: number;
};

type Width = "390" | "desktop";
const WIDTHS = [
  { key: "390", label: "390 px" },
  { key: "desktop", label: "Desktop" },
] as const;

/** A token is reused only while it has more than this left. */
const MIN_LIFE_MS = 60_000;
/** Mobile refreshes its held token this long before it expires. */
const REFRESH_BEFORE_MS = 90_000;

const fresh = (t: PreviewToken | null): t is PreviewToken =>
  t !== null && Date.parse(t.expires_at) - Date.now() > MIN_LIFE_MS;

/**
 * Live preview of the saved draft: an iframe on desktop, a new tab on mobile. After a save the
 * shop inside the iframe re-renders in place (its `PreviewSync` listens and says so); a shop that
 * does not listen, or a token near its end, gets a fresh iframe.
 */
export function PreviewPane({ origin, reloadKey }: PreviewPaneProps) {
  const isMobile = useIsMobile();
  const { mutateAsync } = usePreviewToken();
  const held = useRef<PreviewToken | null>(null);
  const inflight = useRef<Promise<PreviewToken> | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [mount, setMount] = useState(0);
  const [width, setWidth] = useState<Width>("desktop");
  const frame = useRef<HTMLIFrameElement>(null);
  /** The iframe window that said it listens. */
  const listening = useRef<Window | null>(null);

  const url = (t: string) => `${origin}/api/preview?token=${encodeURIComponent(t)}`;

  /** The held token while it is fresh, else a new one (one request at a time). */
  const ensure = useCallback(async () => {
    if (fresh(held.current)) return held.current;
    inflight.current ??= mutateAsync().finally(() => {
      inflight.current = null;
    });
    const next = await inflight.current;
    held.current = next;
    setToken(next.token);
    return next;
  }, [mutateAsync]);

  const reload = useCallback(
    () =>
      ensure().then(
        () => {
          setFailed(false);
          setMount((n) => n + 1);
        },
        () => setFailed(true)
      ),
    [ensure]
  );

  useEffect(() => {
    if (!origin) return;
    const onMessage = (e: MessageEvent) => {
      const inner = frame.current?.contentWindow;
      if (inner && e.source === inner && e.origin === origin)
        if (e.data?.type === "omza:preview-ready") listening.current = inner;
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [origin]);

  // `reloadKey` changes after each save.
  useEffect(() => {
    if (!origin) return;
    const inner = frame.current?.contentWindow;
    if (inner && inner === listening.current && fresh(held.current))
      inner.postMessage({ type: "omza:preview-refresh" }, origin);
    else reload();
  }, [origin, reloadKey, reload]);

  // Mobile opens the preview in a new tab, which must happen synchronously on the tap (iOS blocks
  // a window.open after an await). Keep the held token fresh so the tap always has one.
  useEffect(() => {
    if (!isMobile || !origin || !held.current) return;
    const due = Date.parse(held.current.expires_at) - Date.now() - REFRESH_BEFORE_MS;
    const timer = setTimeout(
      () => {
        held.current = null;
        ensure().catch(() => setFailed(true));
      },
      Math.max(0, due)
    );
    return () => clearTimeout(timer);
  }, [isMobile, origin, token, ensure]);

  if (!origin) {
    return (
      <p className="rounded-lg border p-4 text-sm text-muted-foreground">
        Pratinjau belum tersedia: alamat toko belum dikonfigurasi.
      </p>
    );
  }

  if (isMobile) {
    const openPreview = () => {
      // A held token opens synchronously, so the browser doesn't treat it as a popup.
      if (fresh(held.current))
        return void window.open(url(held.current.token), "_blank", "noopener");
      ensure().then(
        (t) => window.open(url(t.token), "_blank", "noopener"),
        () => setFailed(true)
      );
    };
    return (
      <div className="space-y-2">
        <Button type="button" variant="outline" className="w-full" onClick={openPreview}>
          <Eye /> Pratinjau
        </Button>
        {failed && <p className="text-sm text-destructive">Pratinjau gagal dimuat.</p>}
      </div>
    );
  }

  return (
    // Sticky: the preview stays in view while the seller scrolls a long list of sections.
    <div className="min-w-0 space-y-3 self-start md:sticky md:top-4">
      <div className="flex items-center justify-between gap-2">
        <TabBar
          aria-label="Lebar pratinjau"
          items={WIDTHS}
          active={width}
          onChange={setWidth}
          className="border-b-0"
        />
        <Button type="button" variant="outline" size="sm" onClick={() => reload()}>
          <RotateCw /> Muat ulang
        </Button>
      </div>
      {failed && <p className="text-sm text-destructive">Pratinjau gagal dimuat.</p>}
      <div className="overflow-hidden rounded-lg border bg-muted/40">
        {token && (
          <iframe
            key={`${token}-${mount}`}
            ref={frame}
            title="Pratinjau toko"
            src={url(token)}
            className="mx-auto block border-0 bg-background"
            style={{ width: width === "390" ? "390px" : "100%", height: "calc(100dvh - 8rem)" }}
          />
        )}
      </div>
    </div>
  );
}

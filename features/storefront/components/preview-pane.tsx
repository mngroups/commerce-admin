"use client";

import { useIsMobile } from "@mono/hooks";
import { Button, TabBar } from "@mono/ui";
import { ExternalLink, Eye, RotateCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { usePreviewToken } from "../hooks/use-storefront";
import type { PreviewToken } from "../schema";

export type PreviewPaneProps = {
  /** The storefront origin to preview on; null when the store host isn't configured. */
  origin: string | null;
  /** Bumped by the page after each save, so the preview shows the new draft. */
  reloadKey: number;
  /** Where tokens come from; the active shop's own draft when absent. Keep it stable. */
  requestToken?: () => Promise<PreviewToken>;
};

type Width = "390" | "desktop";
const WIDTHS = [
  { key: "390", label: "390 px" },
  { key: "desktop", label: "Desktop" },
] as const;
/** The screen each mode stands for. The shop lays itself out for it; the pane only scales it. */
const SCREENS: Record<Width, { w: number; h: number }> = {
  "390": { w: 390, h: 844 },
  desktop: { w: 1440, h: 900 },
};

/** A token is reused only while it has more than this left. */
const MIN_LIFE_MS = 60_000;
/** Mobile refreshes its held token this long before it expires. */
const REFRESH_BEFORE_MS = 90_000;

/** How often a shop address that does not open yet is tried again. */
const RETRY_MS = 15_000;

/**
 * Whether the shop's address opens at all. A new shop's has no certificate for a few minutes, and
 * a frame that cannot connect shows the browser's own error page without telling us. The answer
 * itself is opaque (`no-cors`): only connecting matters.
 */
async function opens(origin: string): Promise<boolean> {
  try {
    await fetch(`${origin}/robots.txt`, {
      mode: "no-cors",
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    return true;
  } catch {
    return false;
  }
}

const fresh = (t: PreviewToken | null): t is PreviewToken =>
  t !== null && Date.parse(t.expires_at) - Date.now() > MIN_LIFE_MS;

/**
 * Live preview of the saved draft: an iframe on desktop, a new tab on mobile. After a save the
 * shop inside the iframe re-renders in place (its `PreviewSync` listens and says so); a shop that
 * does not listen, or a token near its end, gets a fresh iframe.
 */
export function PreviewPane({ origin, reloadKey, requestToken }: PreviewPaneProps) {
  const isMobile = useIsMobile();
  const { mutateAsync: draftToken } = usePreviewToken();
  const held = useRef<PreviewToken | null>(null);
  const inflight = useRef<Promise<PreviewToken> | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  /** Whether the shop's address opens; null until checked. The frame waits for true. */
  const [open, setOpen] = useState<boolean | null>(null);
  const [mount, setMount] = useState(0);
  const [width, setWidth] = useState<Width>("desktop");
  const [boxWidth, setBoxWidth] = useState(0);
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setBoxWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  /** The iframe window that said it listens. */
  const listening = useRef<Window | null>(null);

  const url = (t: string) => `${origin}/api/preview?token=${encodeURIComponent(t)}`;

  /** The held token while it is fresh, else a new one (one request at a time). */
  const ensure = useCallback(async () => {
    if (fresh(held.current)) return held.current;
    inflight.current ??= (requestToken ?? draftToken)().finally(() => {
      inflight.current = null;
    });
    const next = await inflight.current;
    held.current = next;
    setToken(next.token);
    return next;
  }, [requestToken, draftToken]);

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

  useEffect(() => {
    if (!origin) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    const check = async () => {
      const ok = await opens(origin);
      if (!live) return;
      setOpen(ok);
      if (!ok) timer = setTimeout(check, RETRY_MS);
    };
    check();
    return () => {
      live = false;
      clearTimeout(timer);
    };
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

  const openPreview = () => {
    // A held token opens synchronously, so the browser doesn't treat it as a popup.
    if (fresh(held.current)) return void window.open(url(held.current.token), "_blank", "noopener");
    ensure().then(
      (t) => window.open(url(t.token), "_blank", "noopener"),
      () => setFailed(true)
    );
  };

  if (open === false) {
    return (
      <div
        role="status"
        className="min-w-0 space-y-1 self-start rounded-lg border p-4 text-sm max-xl:order-first"
      >
        <p className="font-medium">Alamat toko sedang disiapkan</p>
        <p className="text-muted-foreground">
          <span className="break-all">{new URL(origin).host}</span> belum bisa dibuka. Untuk toko
          baru, ini biasanya selesai dalam beberapa menit. Pratinjau muncul sendiri setelah siap,
          dan Anda tetap bisa mengatur tampilan toko.
        </p>
      </div>
    );
  }

  if (isMobile) {
    return (
      <div className="space-y-2">
        <Button type="button" variant="outline" className="w-full" onClick={openPreview}>
          <Eye /> Pratinjau
        </Button>
        {failed && <p className="text-sm text-destructive">Pratinjau gagal dimuat.</p>}
      </div>
    );
  }

  const size = SCREENS[width];
  return (
    // Beside the form it is sticky, so it stays in view along a long list of sections. Where both
    // do not fit side by side, it goes above the form.
    <div className="min-w-0 space-y-3 self-start max-xl:order-first xl:sticky xl:top-4">
      <div className="flex items-center justify-between gap-2">
        <TabBar
          aria-label="Lebar pratinjau"
          items={WIDTHS}
          active={width}
          onChange={setWidth}
          className="border-b-0"
        />
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Muat ulang"
            onClick={() => reload()}
          >
            <RotateCw />
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={openPreview}>
            <ExternalLink /> Buka penuh
          </Button>
        </div>
      </div>
      {failed && <p className="text-sm text-destructive">Pratinjau gagal dimuat.</p>}
      <div
        ref={box}
        className="mx-auto overflow-hidden rounded-lg bg-muted/40 ring-1 ring-border"
        style={{
          aspectRatio: `${size.w} / ${size.h}`,
          // The whole screen fits the pane's width and the window's height.
          maxWidth: `min(${size.w}px, calc((100dvh - 8rem) * ${size.w / size.h}))`,
        }}
      >
        {token && open && (
          <iframe
            key={`${token}-${mount}`}
            ref={frame}
            title="Pratinjau toko"
            src={url(token)}
            className="block origin-top-left border-0 bg-background"
            style={{
              width: size.w,
              height: size.h,
              maxWidth: "none",
              transform: `scale(${Math.min(1, boxWidth / size.w)})`,
            }}
          />
        )}
      </div>
    </div>
  );
}

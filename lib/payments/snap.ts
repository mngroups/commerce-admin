import { z } from "zod";

/**
 * Midtrans Snap.js: the payment popup that opens over the admin instead of leaving it.
 * Ported from omza-storefront `lib/payments/snap.ts`; the hosted page stays the fallback.
 */

/** Opens Snap in a popup instead of `payment_url`; null keeps the hosted page. */
export const snapPopupSchema = z
  .object({
    provider: z.literal("midtrans"),
    token: z.string(),
    client_key: z.string(),
    /** Load the sandbox Snap.js, not the production one. */
    sandbox: z.boolean(),
  })
  .nullable()
  .default(null);
export type SnapPopup = NonNullable<z.infer<typeof snapPopupSchema>>;

type SnapResult = Record<string, unknown>;
type SnapCallbacks = {
  onSuccess?: (result: SnapResult) => void;
  onPending?: (result: SnapResult) => void;
  onError?: (result: SnapResult) => void;
  onClose?: () => void;
};
type Snap = { pay: (token: string, callbacks: SnapCallbacks) => void };

declare global {
  interface Window {
    snap?: Snap;
  }
}

const SCRIPT_ID = "midtrans-snap";

/** Where Snap.js lives for a sandbox or a production key. */
export function snapScriptUrl(sandbox: boolean): string {
  return sandbox
    ? "https://app.sandbox.midtrans.com/snap/snap.js"
    : "https://app.midtrans.com/snap/snap.js";
}

/** Loads Snap.js once and answers it; rejects when the script cannot load. */
export function loadSnap(clientKey: string, sandbox: boolean): Promise<Snap> {
  if (window.snap) return Promise.resolve(window.snap);
  return new Promise((resolve, reject) => {
    document.getElementById(SCRIPT_ID)?.remove();
    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.src = snapScriptUrl(sandbox);
    script.async = true;
    script.dataset.clientKey = clientKey;
    script.onload = () =>
      window.snap ? resolve(window.snap) : reject(new Error("Snap.js loaded without snap"));
    script.onerror = () => {
      script.remove();
      reject(new Error("Snap.js failed to load"));
    };
    document.head.appendChild(script);
  });
}

/**
 * Goes to the gateway's own page in this tab: a new tab opened after an await is blocked
 * silently by Safari and iOS. Only an https link is followed.
 */
function openHostedPage(url: string | null): boolean {
  if (!url || !/^https:\/\//.test(url)) return false;
  window.location.assign(url);
  return true;
}

/**
 * Pays in the Snap popup when there is one, else (or when Snap.js cannot load or the popup
 * errors) on the hosted page. `onDone` runs once the popup closes, or when there is nowhere to
 * go; the status still comes from the gateway's webhook, so the caller refetches.
 */
export async function payWithSnap(
  popup: SnapPopup | null,
  fallbackUrl: string | null,
  callbacks: { onDone: () => void }
): Promise<void> {
  if (popup) {
    try {
      const snap = await loadSnap(popup.client_key, popup.sandbox);
      const done = () => callbacks.onDone();
      snap.pay(popup.token, {
        onSuccess: done,
        onPending: done,
        onClose: done,
        // The popup failed: the hosted page still takes the payment.
        onError: () => {
          if (!openHostedPage(fallbackUrl)) done();
        },
      });
      return;
    } catch {
      // Snap.js blocked or down: the hosted page still takes the payment.
    }
  }
  if (!openHostedPage(fallbackUrl)) callbacks.onDone();
}

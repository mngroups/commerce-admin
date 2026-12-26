import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { loadSnap, payWithSnap, type SnapPopup, snapPopupSchema, snapScriptUrl } from "../snap";

const script = () => document.getElementById("midtrans-snap") as HTMLScriptElement | null;
const POPUP: SnapPopup = {
  provider: "midtrans",
  token: "tok",
  client_key: "SB-Mid-client-1",
  sandbox: true,
};

describe("Snap.js", () => {
  const assign = vi.fn();
  beforeEach(() => {
    assign.mockReset();
    vi.stubGlobal("location", { ...window.location, assign });
  });
  afterEach(() => {
    delete window.snap;
    script()?.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("picks the sandbox or production script", () => {
    expect(snapScriptUrl(true)).toBe("https://app.sandbox.midtrans.com/snap/snap.js");
    expect(snapScriptUrl(false)).toBe("https://app.midtrans.com/snap/snap.js");
  });

  it("loads the script once with the client key", async () => {
    const loading = loadSnap("SB-Mid-client-1", true);
    const tag = script();
    expect(tag?.src).toBe("https://app.sandbox.midtrans.com/snap/snap.js");
    expect(tag?.dataset.clientKey).toBe("SB-Mid-client-1");
    const snap = { pay: vi.fn() };
    window.snap = snap;
    tag?.onload?.(new Event("load"));
    expect(await loading).toBe(snap);
    expect(await loadSnap("SB-Mid-client-1", true)).toBe(snap);
  });

  it("rejects when the script fails or brings no snap", async () => {
    const failing = loadSnap("Mid-client-1", false);
    script()?.onerror?.(new Event("error"));
    await expect(failing).rejects.toThrow("failed to load");
    expect(script()).toBeNull();
    const empty = loadSnap("Mid-client-1", false);
    script()?.onload?.(new Event("load"));
    await expect(empty).rejects.toThrow("without snap");
  });

  it("payWithSnap opens the popup and reports when it closes", async () => {
    const pay = vi.fn((_t: string, cb: { onClose?: () => void }) => cb.onClose?.());
    window.snap = { pay };
    const onDone = vi.fn();
    await payWithSnap(POPUP, "https://pay.test/x", { onDone });
    expect(pay).toHaveBeenCalledWith("tok", expect.any(Object));
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(assign).not.toHaveBeenCalled();
  });

  // Same tab: a new tab opened after an await is blocked silently by Safari and iOS.
  it("payWithSnap falls back to the hosted page in this tab when Snap.js fails", async () => {
    const onDone = vi.fn();
    const paying = payWithSnap(POPUP, "https://pay.test/x", { onDone });
    script()?.onerror?.(new Event("error"));
    await paying;
    expect(assign).toHaveBeenCalledWith("https://pay.test/x");
  });

  it("payWithSnap without a popup goes to the hosted page", async () => {
    await payWithSnap(null, "https://pay.test/x", { onDone: vi.fn() });
    expect(assign).toHaveBeenCalledWith("https://pay.test/x");
  });

  it("payWithSnap goes to the hosted page when the popup errors", async () => {
    window.snap = {
      pay: (_t: string, cb: { onError?: (r: Record<string, unknown>) => void }) => cb.onError?.({}),
    };
    const onDone = vi.fn();
    await payWithSnap(POPUP, "https://pay.test/x", { onDone });
    expect(assign).toHaveBeenCalledWith("https://pay.test/x");
    expect(onDone).not.toHaveBeenCalled();
  });

  it("payWithSnap never follows a non-https fallback, and reports done", async () => {
    const onDone = vi.fn();
    await payWithSnap(null, "data:text/html,hi", { onDone });
    await payWithSnap(null, "http://pay.test/x", { onDone });
    await payWithSnap(null, null, { onDone });
    expect(assign).not.toHaveBeenCalled();
    expect(onDone).toHaveBeenCalledTimes(3);
  });

  it("the schema reads a missing popup as null", () => {
    expect(snapPopupSchema.parse(undefined)).toBeNull();
    expect(snapPopupSchema.parse(POPUP)).toEqual(POPUP);
  });

  // An open DynamicModal sets `pointer-events: none` on <body>, which the popup would inherit.
  it("keeps the popup clickable when it opens over a modal", () => {
    const css = readFileSync("app/globals.css", "utf8");
    expect(css).toMatch(/#snap-midtrans\s*\{[^}]*pointer-events:\s*auto/);
  });
});

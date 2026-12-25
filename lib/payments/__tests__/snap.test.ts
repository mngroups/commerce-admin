import { afterEach, describe, expect, it, vi } from "vitest";

import { loadSnap, payWithSnap, type SnapPopup, snapPopupSchema, snapScriptUrl } from "../snap";

const script = () => document.getElementById("midtrans-snap") as HTMLScriptElement | null;
const POPUP: SnapPopup = {
  provider: "midtrans",
  token: "tok",
  client_key: "SB-Mid-client-1",
  sandbox: true,
};

describe("Snap.js", () => {
  afterEach(() => {
    delete window.snap;
    script()?.remove();
    vi.restoreAllMocks();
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
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    await payWithSnap(POPUP, "https://pay.test/x", { onDone });
    expect(pay).toHaveBeenCalledWith("tok", expect.any(Object));
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(open).not.toHaveBeenCalled();
  });

  it("payWithSnap falls back to the hosted page when Snap.js fails", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    const onDone = vi.fn();
    const paying = payWithSnap(POPUP, "https://pay.test/x", { onDone });
    script()?.onerror?.(new Event("error"));
    await paying;
    expect(open).toHaveBeenCalledWith("https://pay.test/x", "_blank", "noopener");
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("payWithSnap without a popup opens the hosted page", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    const onDone = vi.fn();
    await payWithSnap(null, "https://pay.test/x", { onDone });
    expect(open).toHaveBeenCalledWith("https://pay.test/x", "_blank", "noopener");
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("payWithSnap never opens a non-https fallback", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    const onDone = vi.fn();
    await payWithSnap(null, "data:text/html,hi", { onDone });
    await payWithSnap(null, "http://pay.test/x", { onDone });
    await payWithSnap(null, null, { onDone });
    expect(open).not.toHaveBeenCalled();
    expect(onDone).toHaveBeenCalledTimes(3);
  });

  it("the schema reads a missing popup as null", () => {
    expect(snapPopupSchema.parse(undefined)).toBeNull();
    expect(snapPopupSchema.parse(POPUP)).toEqual(POPUP);
  });
});

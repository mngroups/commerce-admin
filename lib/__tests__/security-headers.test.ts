import { describe, expect, it } from "vitest";

import { contentSecurityPolicy } from "../security-headers";

describe("contentSecurityPolicy", () => {
  // Snap.js (script, iframe, XHR on *.midtrans.com) works only while these stay unset; adding
  // one must allow https://app.midtrans.com, https://app.sandbox.midtrans.com and *.midtrans.com.
  it("leaves script, frame and connect sources open for the Midtrans popup", () => {
    const csp = contentSecurityPolicy();
    expect(csp).not.toMatch(/script-src|frame-src|connect-src|default-src/);
  });
});

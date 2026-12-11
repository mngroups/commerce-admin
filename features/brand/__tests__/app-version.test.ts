import { afterEach, describe, expect, it, vi } from "vitest";

import { appVersion } from "../app-version";

describe("appVersion", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("reads the version next.config.mjs inlines from package.json", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_VERSION", "1.2.3");
    expect(appVersion()).toBe("1.2.3");
  });

  it("says dev when nothing was inlined", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_VERSION", "");
    expect(appVersion()).toBe("dev");
  });
});

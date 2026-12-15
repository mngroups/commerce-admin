import { brandTokens } from "@mono/ui/brand";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const pathname = vi.fn();
vi.mock("next/headers", () => ({ headers: async () => ({ get: pathname }) }));
const getActiveOrg = vi.fn();
vi.mock("@/lib/permissions/server", () => ({ getActiveOrg }));
const fetchMock = vi.fn();

let getPageTheme: typeof import("../org-theme").getPageTheme;

const DEFAULT = { dark: false, heroColor: null, tokens: {} };
const respond = (body: unknown, status = 200) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));

describe("getPageTheme", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    // The module remembers themes; start each test without any.
    vi.resetModules();
    ({ getPageTheme } = await import("../org-theme"));
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("AUTH_PORTAL_URL", "https://auth.test/");
    pathname.mockReturnValue("/projects");
    getActiveOrg.mockResolvedValue({ org: { id: "o1", name: "PT A" }, orgCount: 1 });
  });

  it("returns the active organization's mode and colours, time-limited", async () => {
    respond({ mode: "dark", heroColor: "#e11d48" });
    expect(await getPageTheme()).toEqual({
      dark: true,
      heroColor: "#e11d48",
      tokens: brandTokens("#e11d48", "dark"),
    });
    expect(fetchMock).toHaveBeenCalledWith("https://auth.test/branding/org-themes/o1", {
      cache: "no-store",
      signal: expect.any(AbortSignal),
    });
  });

  it("changes nothing for an organization that set nothing", async () => {
    respond({ mode: "light", heroColor: null });
    expect(await getPageTheme()).toEqual(DEFAULT);
  });

  it.each([
    ["an injected value", { mode: "dark", heroColor: "red;background:url(//x)" }],
    ["an unknown mode", { mode: "sepia", heroColor: null }],
    ["an unexpected shape", { data: {} }],
  ])("falls back to the default on %s", async (_name, body) => {
    respond(body);
    expect(await getPageTheme()).toEqual(DEFAULT);
  });

  describe("over time", () => {
    beforeEach(() => void vi.useFakeTimers({ toFake: ["Date"] }));
    afterEach(() => void vi.useRealTimers());
    const pass = (ms: number) => vi.setSystemTime(Date.now() + ms);

    it("asks once per 30 seconds and then shows a change on the very first visit", async () => {
      respond({ mode: "light", heroColor: null });
      expect((await getPageTheme()).dark).toBe(false);
      respond({ mode: "dark", heroColor: null });
      pass(29_000);
      expect((await getPageTheme()).dark).toBe(false);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      pass(1_000);
      expect((await getPageTheme()).dark).toBe(true);
    });

    it("keeps organizations apart", async () => {
      respond({ mode: "dark", heroColor: null });
      expect((await getPageTheme()).dark).toBe(true);
      getActiveOrg.mockResolvedValue({ org: { id: "o2", name: "PT B" }, orgCount: 1 });
      respond({ mode: "light", heroColor: null });
      expect((await getPageTheme()).dark).toBe(false);
    });

    it("keeps the last look while auth is down, waiting for it once per 30 seconds", async () => {
      respond({ mode: "dark", heroColor: null });
      await getPageTheme();
      pass(30_000);
      fetchMock.mockClear();
      fetchMock.mockRejectedValue(new DOMException("timeout", "TimeoutError"));
      expect((await getPageTheme()).dark).toBe(true);
      expect((await getPageTheme()).dark).toBe(true);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      pass(30_000);
      respond({ message: "x" }, 503);
      expect((await getPageTheme()).dark).toBe(true);
      pass(30_000);
      respond({ message: "x" }, 404);
      expect((await getPageTheme()).dark).toBe(false);
    });
  });

  it("falls back to the default when auth is missing, refuses or is unreachable", async () => {
    respond({ message: "x" }, 404);
    expect(await getPageTheme()).toEqual(DEFAULT);
    fetchMock.mockRejectedValue(new DOMException("timeout", "TimeoutError"));
    expect(await getPageTheme()).toEqual(DEFAULT);
    getActiveOrg.mockRejectedValue(new Error("NEXT_REDIRECT"));
    expect(await getPageTheme()).toEqual(DEFAULT);
    fetchMock.mockClear();
    getActiveOrg.mockResolvedValue({ org: null, orgCount: 0 });
    expect(await getPageTheme()).toEqual(DEFAULT);
    vi.stubEnv("AUTH_PORTAL_URL", "");
    expect(await getPageTheme()).toEqual(DEFAULT);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(["/login", "/logout", null])(
    "keeps %s on the default look without asking for the org",
    async (path) => {
      pathname.mockReturnValue(path);
      expect(await getPageTheme()).toEqual(DEFAULT);
      expect(getActiveOrg).not.toHaveBeenCalled();
    }
  );
});

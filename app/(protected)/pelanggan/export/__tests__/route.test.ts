import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getAccessToken = vi.fn();
vi.mock("@/lib/session", () => ({
  getAccessToken: () => getAccessToken(),
  getRefreshToken: async () => undefined,
  obtainRefreshedToken: async () => "unused",
}));

const { GET } = await import("../route");

describe("GET /pelanggan/export", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("API_BASE_URL", "http://api.test");
    getAccessToken.mockResolvedValue("tok");
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("answers 401 text without a session", async () => {
    getAccessToken.mockResolvedValue(undefined);
    const res = await GET();
    expect(res.status).toBe(401);
    expect(await res.text()).toBe("Sesi berakhir, muat ulang halaman");
  });

  it("passes the API's 403 message through", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ message: "Anda tidak punya akses ekspor" }), { status: 403 })
    );
    const res = await GET();
    expect(fetchMock.mock.calls[0][0]).toBe("http://api.test/v1/customers/export");
    expect(res.status).toBe(403);
    expect(await res.text()).toBe("Anda tidak punya akses ekspor");
  });

  it("falls back to its own message", async () => {
    fetchMock.mockResolvedValue(new Response("boom", { status: 500 }));
    expect(await (await GET()).text()).toBe("Gagal mengekspor pelanggan");
  });
});

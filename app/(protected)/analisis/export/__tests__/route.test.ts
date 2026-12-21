import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getAccessToken = vi.fn();
vi.mock("@/lib/session", () => ({
  getAccessToken: () => getAccessToken(),
  getRefreshToken: async () => undefined,
  obtainRefreshedToken: async () => "unused",
}));

const { GET } = await import("../route");

const get = (query = "") => GET(new Request(`http://admin.test/analisis/export${query}`));

describe("GET /analisis/export", () => {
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

  it("forwards the API's CSV with its filename", async () => {
    fetchMock.mockResolvedValue(
      new Response("date,visitors\n", {
        headers: {
          "content-type": "text/csv",
          "content-disposition": 'attachment; filename="analisis-90d.csv"',
        },
      })
    );
    const res = await get("?range=90");
    expect(fetchMock.mock.calls[0][0]).toBe("http://api.test/v1/analytics/export.csv?range=90");
    expect(fetchMock.mock.calls[0][1].headers).toEqual({ authorization: "Bearer tok" });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-disposition")).toBe('attachment; filename="analisis-90d.csv"');
    expect(await res.text()).toBe("date,visitors\n");
  });

  it("asks for 30 days when the range is missing or unknown", async () => {
    fetchMock.mockResolvedValue(new Response("x"));
    await get("?range=1000");
    await get();
    expect(fetchMock.mock.calls.map((c) => c[0])).toEqual([
      "http://api.test/v1/analytics/export.csv?range=30",
      "http://api.test/v1/analytics/export.csv?range=30",
    ]);
  });

  it("passes the API's plan-limit message through", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ message: "Tersedia mulai paket Tumbuh" }), { status: 403 })
    );
    const res = await get("?range=7");
    expect(res.status).toBe(403);
    expect(await res.text()).toBe("Tersedia mulai paket Tumbuh");
  });

  it("answers 401 text without a session", async () => {
    getAccessToken.mockResolvedValue(undefined);
    expect((await get()).status).toBe(401);
  });
});

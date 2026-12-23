import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getAccessToken = vi.fn();
const getRefreshToken = vi.fn();
const obtainRefreshedToken = vi.fn();
vi.mock("@/lib/session", () => ({
  getAccessToken: () => getAccessToken(),
  getRefreshToken: () => getRefreshToken(),
  obtainRefreshedToken: () => obtainRefreshedToken(),
}));

const { proxyDownload } = await import("../api-download");

describe("proxyDownload", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("API_BASE_URL", "http://api.test");
    getAccessToken.mockResolvedValue("tok");
    getRefreshToken.mockResolvedValue(undefined);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("names the active shop", async () => {
    const { cookies } = await import("next/headers");
    const get = (name: string) => (name === "mc_active_shop" ? { value: "s-2" } : undefined);
    vi.mocked(cookies).mockReturnValueOnce({ get } as never);
    fetchMock.mockResolvedValue(new Response("a,b", { status: 200 }));
    await proxyDownload("/v1/customers/export", "Gagal");
    expect(fetchMock.mock.calls[0][1].headers).toEqual({
      "x-omza-shop": "s-2",
      authorization: "Bearer tok",
    });
  });

  it("answers 401 without a session token", async () => {
    getAccessToken.mockResolvedValue(undefined);
    const res = await proxyDownload("/v1/customers/export", "Gagal");
    expect(res.status).toBe(401);
    expect(await res.text()).toBe("Sesi berakhir, muat ulang halaman");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("passes the API's message through on an error", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ message: "Akses ditolak" }), { status: 403 })
    );
    const res = await proxyDownload("/v1/customers/export", "Gagal mengekspor");
    expect(res.status).toBe(403);
    expect(await res.text()).toBe("Akses ditolak");
  });

  it("falls back to the given message when the error is not JSON", async () => {
    fetchMock.mockResolvedValue(new Response("boom", { status: 500 }));
    const res = await proxyDownload("/x", "Gagal mengekspor");
    expect(await res.text()).toBe("Gagal mengekspor");
  });

  it("reports an upstream 401 as an expired session", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 401 }));
    const res = await proxyDownload("/x", "Gagal");
    expect(res.status).toBe(401);
    expect(await res.text()).toBe("Sesi berakhir, muat ulang halaman");
  });

  it("streams the body with the bearer token and keeps the download headers", async () => {
    fetchMock.mockResolvedValue(
      new Response("a,b\n", {
        status: 200,
        headers: {
          "content-type": "text/csv; charset=utf-8",
          "content-disposition": 'attachment; filename="pelanggan.csv"',
        },
      })
    );
    const res = await proxyDownload("/v1/customers/export", "Gagal");
    expect(fetchMock).toHaveBeenCalledWith(
      "http://api.test/v1/customers/export",
      expect.objectContaining({ headers: { authorization: "Bearer tok" }, cache: "no-store" })
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/csv; charset=utf-8");
    expect(res.headers.get("content-disposition")).toBe('attachment; filename="pelanggan.csv"');
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(await res.text()).toBe("a,b\n");
  });

  it("defaults the content type and omits a missing disposition", async () => {
    fetchMock.mockResolvedValue(new Response(new Uint8Array([120]), { status: 200 }));
    const res = await proxyDownload("/x", "Gagal");
    expect(res.headers.get("content-type")).toBe("application/octet-stream");
    expect(res.headers.get("content-disposition")).toBeNull();
  });

  describe("an expired access token with a live refresh token", () => {
    const csv = () => new Response("a,b", { status: 200, headers: { "content-type": "text/csv" } });
    const authOf = (call: number) =>
      (fetchMock.mock.calls[call][1] as { headers: Record<string, string> }).headers.authorization;

    it("refreshes first when the access cookie is gone", async () => {
      getAccessToken.mockResolvedValue(undefined);
      getRefreshToken.mockResolvedValue("rt");
      obtainRefreshedToken.mockResolvedValue("fresh");
      fetchMock.mockResolvedValue(csv());
      const res = await proxyDownload("/v1/customers/export", "Gagal");
      expect(res.status).toBe(200);
      expect(authOf(0)).toBe("Bearer fresh");
    });

    it("refreshes and retries once after a 401", async () => {
      getRefreshToken.mockResolvedValue("rt");
      obtainRefreshedToken.mockResolvedValue("fresh");
      fetchMock
        .mockResolvedValueOnce(new Response("{}", { status: 401 }))
        .mockResolvedValueOnce(csv());
      const res = await proxyDownload("/v1/customers/export", "Gagal");
      expect(res.status).toBe(200);
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(authOf(1)).toBe("Bearer fresh");
    });

    it("reports the session as ended when the refresh is refused", async () => {
      getAccessToken.mockResolvedValue(undefined);
      getRefreshToken.mockResolvedValue("rt");
      obtainRefreshedToken.mockRejectedValue(new Error("refresh rejected"));
      const res = await proxyDownload("/v1/customers/export", "Gagal");
      expect(res.status).toBe(401);
      expect(await res.text()).toBe("Sesi berakhir, muat ulang halaman");
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });

  it("answers 502 with the fallback when the API is unreachable", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    const res = await proxyDownload("/v1/customers/export", "Gagal mengekspor pelanggan");
    expect(res.status).toBe(502);
    expect(await res.text()).toBe("Gagal mengekspor pelanggan");
  });
});

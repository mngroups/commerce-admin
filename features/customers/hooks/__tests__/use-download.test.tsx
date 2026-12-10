import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const toastError = vi.fn();
vi.mock("@/lib/toast", () => ({ toast: { error: toastError, success: vi.fn() } }));

const { useDownload } = await import("../use-download");

describe("useDownload", () => {
  const fetchMock = vi.fn();
  const createObjectURL = vi.fn(() => "blob:csv");
  const revokeObjectURL = vi.fn();
  let clicked: HTMLAnchorElement[] = [];

  beforeEach(() => {
    clicked = [];
    vi.stubGlobal("fetch", fetchMock);
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      clicked.push(this);
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it("toasts the error text and saves nothing on a refusal", async () => {
    fetchMock.mockResolvedValue(new Response("Sesi berakhir, muat ulang halaman", { status: 401 }));
    const { result } = renderHook(() => useDownload());
    await act(() => result.current.download("/pelanggan/export", "pelanggan.csv"));
    expect(fetchMock).toHaveBeenCalledWith("/pelanggan/export", { cache: "no-store" });
    expect(toastError).toHaveBeenCalledWith("Sesi berakhir, muat ulang halaman");
    expect(createObjectURL).not.toHaveBeenCalled();
    expect(clicked).toHaveLength(0);
  });

  it("saves the file under the API's filename", async () => {
    fetchMock.mockResolvedValue(
      new Response("a,b", {
        status: 200,
        headers: { "content-disposition": 'attachment; filename="pelanggan-2026-12-10.csv"' },
      })
    );
    const { result } = renderHook(() => useDownload());
    await act(() => result.current.download("/pelanggan/export", "pelanggan.csv"));
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(clicked).toHaveLength(1);
    expect(clicked[0].download).toBe("pelanggan-2026-12-10.csv");
    expect(clicked[0].href).toBe("blob:csv");
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:csv");
    expect(result.current.isDownloading).toBe(false);
  });

  it("falls back to the given filename and to a generic error", async () => {
    fetchMock.mockResolvedValueOnce(new Response("a,b", { status: 200 }));
    const { result } = renderHook(() => useDownload());
    await act(() => result.current.download("/pelanggan/export", "pelanggan.csv"));
    expect(clicked[0].download).toBe("pelanggan.csv");
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await act(() => result.current.download("/pelanggan/export", "pelanggan.csv"));
    expect(toastError).toHaveBeenCalledWith("Gagal mengunduh file");
  });
});

describe("filenameFrom", async () => {
  const { filenameFrom } = await import("../use-download");
  it.each([
    [null, null],
    ["attachment", null],
    ['attachment; filename="a.csv"', "a.csv"],
    ["attachment; filename=a.csv", "a.csv"],
    ["attachment; filename=\"a.csv\"; filename*=UTF-8''pelanggan%20toko.csv", "pelanggan toko.csv"],
    ["attachment; filename=\"a.csv\"; filename*=UTF-8''%E0%A4%A", "a.csv"],
  ])("%s → %s", (header, name) => {
    expect(filenameFrom(header)).toBe(name);
  });
});

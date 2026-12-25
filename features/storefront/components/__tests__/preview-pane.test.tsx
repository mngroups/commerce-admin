import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fail, ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

const actions = { previewTokenAction: vi.fn() };
vi.mock("../../actions/storefront.actions", () => actions);
let mobile = false;
vi.mock("@mono/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mono/hooks")>()),
  useIsMobile: () => mobile,
}));

const { PreviewPane } = await import("../preview-pane");

const ORIGIN = "https://toko-1.omza.mngroup.id";
const token = (t: string, ms: number) =>
  ok({ token: t, expires_at: new Date(Date.now() + ms).toISOString() });
const reach = vi.fn<typeof fetch>();
const frame = () => screen.findByTitle("Pratinjau toko");

describe("PreviewPane", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mobile = false;
    vi.stubGlobal("fetch", reach);
    reach.mockReset().mockResolvedValue(new Response());
    actions.previewTokenAction.mockResolvedValue(token("t1", 600_000));
  });

  it("loads the storefront preview with a token", async () => {
    renderShop(<PreviewPane origin={ORIGIN} reloadKey={0} />);
    expect(await frame()).toHaveAttribute("src", `${ORIGIN}/api/preview?token=t1`);
  });

  it("takes its token from another source when given one", async () => {
    const requestToken = vi.fn(async () => ({
      token: "tema",
      expires_at: new Date(Date.now() + 600_000).toISOString(),
    }));
    renderShop(<PreviewPane origin={ORIGIN} reloadKey={0} requestToken={requestToken} />);
    expect(await frame()).toHaveAttribute("src", `${ORIGIN}/api/preview?token=tema`);
    expect(actions.previewTokenAction).not.toHaveBeenCalled();
  });

  it("fetches a new token after a save when the old one is about to expire", async () => {
    actions.previewTokenAction
      .mockResolvedValueOnce(token("t1", 30_000))
      .mockResolvedValueOnce(token("t2", 600_000));
    const { rerender } = renderShop(<PreviewPane origin={ORIGIN} reloadKey={0} />);
    expect(await frame()).toHaveAttribute("src", expect.stringContaining("token=t1"));
    rerender(<PreviewPane origin={ORIGIN} reloadKey={1} />);
    await waitFor(async () =>
      expect(await frame()).toHaveAttribute("src", expect.stringContaining("token=t2"))
    );
    expect(actions.previewTokenAction).toHaveBeenCalledTimes(2);
  });

  it("reloads with the token it still holds", async () => {
    const user = userEvent.setup();
    renderShop(<PreviewPane origin={ORIGIN} reloadKey={0} />);
    const before = await frame();
    await user.click(screen.getByRole("button", { name: "Muat ulang" }));
    await waitFor(() => expect(screen.getByTitle("Pratinjau toko")).not.toBe(before));
    expect(actions.previewTokenAction).toHaveBeenCalledTimes(1);
  });

  it("refreshes a listening preview in place, keeping its frame", async () => {
    const { rerender } = renderShop(<PreviewPane origin={ORIGIN} reloadKey={0} />);
    const before = (await frame()) as HTMLIFrameElement;
    const post = vi.spyOn(before.contentWindow as Window, "postMessage");
    const ready = (origin: string) =>
      act(() => {
        window.dispatchEvent(
          new MessageEvent("message", {
            data: { type: "omza:preview-ready" },
            origin,
            source: before.contentWindow,
          })
        );
      });
    ready(ORIGIN);
    rerender(<PreviewPane origin={ORIGIN} reloadKey={1} />);
    await waitFor(() =>
      expect(post).toHaveBeenCalledWith({ type: "omza:preview-refresh" }, ORIGIN)
    );
    expect(screen.getByTitle("Pratinjau toko")).toBe(before);
  });

  it("does not trust a ready message from another site", async () => {
    const { rerender } = renderShop(<PreviewPane origin={ORIGIN} reloadKey={0} />);
    const before = (await frame()) as HTMLIFrameElement;
    act(() => {
      window.dispatchEvent(
        new MessageEvent("message", {
          data: { type: "omza:preview-ready" },
          origin: "https://evil.test",
          source: before.contentWindow,
        })
      );
    });
    rerender(<PreviewPane origin={ORIGIN} reloadKey={1} />);
    await waitFor(() => expect(screen.getByTitle("Pratinjau toko")).not.toBe(before));
  });

  describe("screen size", () => {
    const original = globalThis.ResizeObserver;
    let resize: (width: number) => void = () => {};
    beforeEach(() => {
      globalThis.ResizeObserver = class {
        constructor(cb: ResizeObserverCallback) {
          resize = (width) =>
            act(() => cb([{ contentRect: { width } } as ResizeObserverEntry], this));
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    });
    afterEach(() => {
      globalThis.ResizeObserver = original;
    });

    it("shows a whole 1440 x 900 desktop screen, scaled down to the pane", async () => {
      renderShop(<PreviewPane origin={ORIGIN} reloadKey={0} />);
      const el = await frame();
      resize(720);
      expect(el).toHaveStyle({ width: "1440px", height: "900px", transform: "scale(0.5)" });
      expect(el.parentElement).toHaveStyle({ aspectRatio: "1440 / 900" });
    });

    it("never enlarges the screen past its real size", async () => {
      renderShop(<PreviewPane origin={ORIGIN} reloadKey={0} />);
      const el = await frame();
      resize(1800);
      expect(el).toHaveStyle({ transform: "scale(1)" });
    });

    it("switches to a phone screen in the same frame", async () => {
      const user = userEvent.setup();
      renderShop(<PreviewPane origin={ORIGIN} reloadKey={0} />);
      const el = await frame();
      await user.click(screen.getByRole("tab", { name: "390 px" }));
      resize(390);
      expect(screen.getByTitle("Pratinjau toko")).toBe(el);
      expect(el).toHaveStyle({ width: "390px", height: "844px", transform: "scale(1)" });
      expect(el.parentElement).toHaveStyle({ aspectRatio: "390 / 844" });
    });
  });

  it("opens the preview in a new tab on mobile", async () => {
    mobile = true;
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    const user = userEvent.setup();
    renderShop(<PreviewPane origin={ORIGIN} reloadKey={0} />);
    await user.click(await screen.findByRole("button", { name: "Pratinjau" }));
    await waitFor(() =>
      expect(open).toHaveBeenCalledWith(`${ORIGIN}/api/preview?token=t1`, "_blank", "noopener")
    );
    expect(screen.queryByTitle("Pratinjau toko")).not.toBeInTheDocument();
  });

  it("opens the preview at full size from the desktop pane", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    const user = userEvent.setup();
    renderShop(<PreviewPane origin={ORIGIN} reloadKey={0} />);
    await frame();
    await user.click(screen.getByRole("button", { name: "Buka penuh" }));
    expect(open).toHaveBeenCalledWith(`${ORIGIN}/api/preview?token=t1`, "_blank", "noopener");
  });

  it("keeps a fresh token on mobile so the tab opens without a popup block", async () => {
    mobile = true;
    actions.previewTokenAction
      .mockResolvedValueOnce(token("t1", 80_000))
      .mockResolvedValueOnce(token("t2", 600_000));
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    const user = userEvent.setup();
    renderShop(<PreviewPane origin={ORIGIN} reloadKey={0} />);
    await waitFor(() => expect(actions.previewTokenAction).toHaveBeenCalledTimes(2));
    await user.click(screen.getByRole("button", { name: "Pratinjau" }));
    expect(open).toHaveBeenCalledWith(`${ORIGIN}/api/preview?token=t2`, "_blank", "noopener");
  });

  it("says the address is being prepared, then shows the preview once it opens", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      reach.mockRejectedValueOnce(new TypeError("Failed to fetch"));
      renderShop(<PreviewPane origin={ORIGIN} reloadKey={0} />);
      expect(await screen.findByText("Alamat toko sedang disiapkan")).toBeInTheDocument();
      expect(screen.getByText("toko-1.omza.mngroup.id")).toBeInTheDocument();
      expect(screen.queryByTitle("Pratinjau toko")).not.toBeInTheDocument();
      await act(() => vi.advanceTimersByTimeAsync(15_000));
      expect(await frame()).toHaveAttribute("src", `${ORIGIN}/api/preview?token=t1`);
      expect(screen.queryByText("Alamat toko sedang disiapkan")).not.toBeInTheDocument();
      expect(reach).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("explains a missing store host", () => {
    renderShop(<PreviewPane origin={null} reloadKey={0} />);
    expect(screen.getByText(/Pratinjau belum tersedia/)).toBeInTheDocument();
    expect(actions.previewTokenAction).not.toHaveBeenCalled();
  });

  it("says when the token cannot be fetched", async () => {
    actions.previewTokenAction.mockResolvedValue(fail("Gagal membuat token"));
    renderShop(<PreviewPane origin={ORIGIN} reloadKey={0} />);
    expect(await screen.findByText("Pratinjau gagal dimuat.")).toBeInTheDocument();
  });
});

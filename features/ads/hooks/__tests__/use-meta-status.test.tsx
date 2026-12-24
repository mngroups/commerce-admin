import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ShopProvider } from "@/features/shop/shop-context";

const actions = {
  completeMetaAction: vi.fn(),
  connectMetaAction: vi.fn(),
  disconnectMetaAction: vi.fn(),
  getMetaAccountsAction: vi.fn(),
  getMetaStatusAction: vi.fn(),
  pickMetaAccountAction: vi.fn(),
};
vi.mock("../../actions/meta.actions", () => actions);
const toastError = vi.fn();
vi.mock("@/lib/toast", () => ({ toast: { error: (m: string) => toastError(m) } }));

const hooks = await import("../use-meta-status");

function setup<T>(hook: () => T) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(qc, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <ShopProvider shopId="s1" singleShop={false}>
      <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    </ShopProvider>
  );
  return { qc, invalidate, ...renderHook(hook, { wrapper }) };
}

describe("use-meta-status", () => {
  beforeEach(() => vi.clearAllMocks());

  it("caches the status and the accounts under the shop's key", async () => {
    actions.getMetaStatusAction.mockResolvedValue({ available: true });
    actions.getMetaAccountsAction.mockResolvedValue([]);
    const { qc, result } = setup(() => ({
      s: hooks.useMetaStatus(true),
      a: hooks.useMetaAccounts(true),
    }));
    await waitFor(() => expect(result.current.a.data).toEqual([]));
    expect(qc.getQueryData(["shop", "s1", "ads-meta"])).toEqual({ available: true });
  });

  it("sends the browser to Meta's address", async () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign });
    actions.connectMetaAction.mockResolvedValue({ ok: true, data: { url: "https://meta.test/x" } });
    const { result } = setup(() => hooks.useConnectMeta());
    await act(() => result.current.mutateAsync());
    expect(assign).toHaveBeenCalledWith("https://meta.test/x");
    vi.unstubAllGlobals();
  });

  it("refreshes the status and the report after each change", async () => {
    actions.completeMetaAction.mockResolvedValue({ ok: true, data: { result: "pick" } });
    actions.pickMetaAccountAction.mockResolvedValue({ ok: true, data: {} });
    actions.disconnectMetaAction.mockResolvedValue({ ok: true, data: {} });
    const { result, invalidate } = setup(() => ({
      c: hooks.useCompleteMeta(),
      p: hooks.usePickMetaAccount(),
      d: hooks.useDisconnectMeta(),
    }));
    await act(() => result.current.c.mutateAsync({ code: "c", state: "s" }));
    await act(() => result.current.p.mutateAsync("act_1"));
    await act(() => result.current.d.mutateAsync());
    expect(actions.pickMetaAccountAction).toHaveBeenCalledWith("act_1");
    const keys = invalidate.mock.calls.map((c) => (c[0] as { queryKey: unknown[] }).queryKey);
    expect(keys).toContainEqual(["shop", "s1", "ads-meta"]);
    expect(keys).toContainEqual(["shop", "s1", "ads-report"]);
    expect(keys).toHaveLength(6);
  });

  it("toasts the API's message when a change fails", async () => {
    actions.disconnectMetaAction.mockResolvedValue({
      ok: false,
      error: { message: "Meta sedang tidak bisa dihubungi. Coba lagi nanti.", status: 502 },
    });
    const { result } = setup(() => hooks.useDisconnectMeta());
    await act(() => result.current.mutateAsync().catch(() => {}));
    expect(toastError).toHaveBeenCalledWith("Meta sedang tidak bisa dihubungi. Coba lagi nanti.");
  });
});

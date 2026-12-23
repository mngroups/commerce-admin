import { ApiError } from "@mono/auth";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { contractKeys, contractNullableKeys, nullableKeys } from "@/test-utils/contract";
import { shopQueryWrapper } from "@/test-utils/query";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));
vi.mock("@mono/auth/react", () => ({ useCan: () => canManage }));
let canManage = true;

const { refundConsentViewSchema } = await import("../schema");
const actions = await import("../actions/refund-consent.actions");
const { useRefundConsent, useAcceptRefundConsent, useWithdrawRefundConsent } = await import(
  "../hooks/use-refund-consent"
);

const PATH = "/v1/shop/refund-consent";
const VIEW = { required: true, version: "2026-12-22", consent: null, current: false };

describe("refund consent data", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    canManage = true;
  });

  it("mirrors the API", () => {
    expect(Object.keys(refundConsentViewSchema.shape).sort()).toEqual(contractKeys(PATH, "get"));
    expect(nullableKeys(refundConsentViewSchema)).toEqual(contractNullableKeys(PATH, "get"));
    const consent = refundConsentViewSchema.shape.consent.unwrap().shape;
    expect(Object.keys(consent).sort()).toEqual(["accepted_at", "accepted_by_name", "version"]);
  });

  it("calls the consent endpoint", async () => {
    apiData.mockResolvedValue(null);
    await actions.getRefundConsentAction();
    await actions.acceptRefundConsentAction("v1");
    await actions.withdrawRefundConsentAction();
    expect(apiData.mock.calls.map((c) => c.slice(0, 2))).toEqual([
      [PATH, { method: "GET" }],
      [PATH, { method: "POST", body: JSON.stringify({ version: "v1" }) }],
      [PATH, { method: "DELETE" }],
    ]);
  });

  it("reads the view only for staff who may manage settings", async () => {
    apiData.mockResolvedValue(VIEW);
    const { wrapper } = shopQueryWrapper();
    const { result, rerender } = renderHook(() => useRefundConsent(), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual(VIEW));
    canManage = false;
    const { wrapper: other } = shopQueryWrapper("s2");
    const denied = renderHook(() => useRefundConsent(), { wrapper: other });
    rerender();
    expect(denied.result.current.fetchStatus).toBe("idle");
  });
});

describe("refund consent mutations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    canManage = true;
  });

  it("accepting answers the view, which becomes the cache", async () => {
    const accepted = {
      ...VIEW,
      current: true,
      consent: {
        version: "2026-12-22",
        accepted_at: "2026-12-23T00:00:00Z",
        accepted_by_name: "Sari",
      },
    };
    apiData.mockResolvedValueOnce(VIEW).mockResolvedValueOnce(accepted);
    const { wrapper } = shopQueryWrapper();
    const { result } = renderHook(() => ({ q: useRefundConsent(), a: useAcceptRefundConsent() }), {
      wrapper,
    });
    await waitFor(() => expect(result.current.q.data).toEqual(VIEW));
    await act(() => result.current.a.mutateAsync("2026-12-22"));
    await waitFor(() => expect(result.current.q.data).toEqual(accepted));
  });

  it("withdrawing reads the view again", async () => {
    apiData.mockResolvedValueOnce(VIEW).mockResolvedValueOnce(null).mockResolvedValueOnce(VIEW);
    const { wrapper } = shopQueryWrapper();
    const { result } = renderHook(
      () => ({ q: useRefundConsent(), w: useWithdrawRefundConsent() }),
      {
        wrapper,
      }
    );
    await waitFor(() => expect(result.current.q.data).toEqual(VIEW));
    await act(() => result.current.w.mutateAsync(undefined));
    await waitFor(() => expect(apiData).toHaveBeenCalledTimes(3));
  });

  it("surfaces the API's message when it refuses", async () => {
    apiData.mockRejectedValue(new ApiError("Versi persetujuan sudah usang", 409, 409));
    const { wrapper } = shopQueryWrapper();
    const { result } = renderHook(() => useAcceptRefundConsent(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync("old").catch(() => {});
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

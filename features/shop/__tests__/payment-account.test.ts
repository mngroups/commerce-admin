import { ApiError } from "@mono/auth";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { contractKeys } from "@/test-utils/contract";
import { PAYMENT_ACCOUNT } from "@/test-utils/fixtures/shop";
import { shopQueryWrapper } from "@/test-utils/query";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));

const { paymentAccountSchema } = await import("../schema");
const actions = await import("../actions/payment-account.actions");
const { usePaymentAccount, useConnectPaymentAccount, useDisconnectPaymentAccount } = await import(
  "../hooks/use-payment-account"
);

describe("payment account data", () => {
  beforeEach(() => vi.clearAllMocks());

  it("mirrors the API", () => {
    expect(Object.keys(paymentAccountSchema.unwrap().shape).sort()).toEqual(
      contractKeys("/v1/shop/payment-account", "get")
    );
    expect(paymentAccountSchema.parse(PAYMENT_ACCOUNT)).toEqual(PAYMENT_ACCOUNT);
    expect(paymentAccountSchema.parse(null)).toBeNull();
  });

  it("reads the account, and reports 503 as unavailable", async () => {
    apiData.mockResolvedValue(PAYMENT_ACCOUNT);
    expect(await actions.getPaymentAccountAction()).toEqual({
      available: true,
      account: PAYMENT_ACCOUNT,
    });
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual([
      "/v1/shop/payment-account",
      { method: "GET" },
    ]);
    apiData.mockRejectedValue(new ApiError("Pembayaran online belum tersedia", 503, 503));
    expect(await actions.getPaymentAccountAction()).toEqual({ available: false });
    apiData.mockRejectedValue(new ApiError("Terjadi kesalahan", 500, 500));
    await expect(actions.getPaymentAccountAction()).rejects.toThrow("Terjadi kesalahan");
  });

  it("accepts a Midtrans account and sends a Midtrans server key", async () => {
    const midtrans = {
      ...PAYMENT_ACCOUNT,
      provider: "midtrans" as const,
      webhook_url: "https://api.toko.test/store/v1/payments/webhook/midtrans/acc-2",
    };
    expect(paymentAccountSchema.parse(midtrans)).toEqual(midtrans);
    apiData.mockResolvedValue(midtrans);
    await actions.connectPaymentAccountAction({
      provider: "midtrans",
      server_key: "SB-Mid-server-1",
      signature_key: "sig-1",
      client_key: "SB-Mid-client-1",
    });
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual([
      "/v1/shop/payment-account",
      {
        method: "PUT",
        body: '{"provider":"midtrans","server_key":"SB-Mid-server-1","signature_key":"sig-1","client_key":"SB-Mid-client-1"}',
      },
    ]);
  });

  it("connects with the keys and disconnects", async () => {
    apiData.mockResolvedValue(PAYMENT_ACCOUNT);
    expect(
      await actions.connectPaymentAccountAction({
        provider: "xendit",
        secret_key: "xnd_1",
        callback_token: "cb",
      })
    ).toEqual({ ok: true, data: PAYMENT_ACCOUNT });
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual([
      "/v1/shop/payment-account",
      {
        method: "PUT",
        body: '{"provider":"xendit","secret_key":"xnd_1","callback_token":"cb"}',
      },
    ]);
    apiData.mockResolvedValue(null);
    expect(await actions.disconnectPaymentAccountAction()).toEqual({ ok: true, data: null });
    expect(apiData.mock.calls[1].slice(0, 2)).toEqual([
      "/v1/shop/payment-account",
      { method: "DELETE" },
    ]);
  });

  it("caches under the shop and stores what connect and disconnect return", async () => {
    apiData.mockResolvedValue(null);
    const { qc, wrapper } = shopQueryWrapper();
    const { result } = renderHook(() => usePaymentAccount(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(qc.getQueryData(["shop", "s1", "payment-account"])).toEqual({
      available: true,
      account: null,
    });
    apiData.mockResolvedValue(PAYMENT_ACCOUNT);
    const connect = renderHook(() => useConnectPaymentAccount(), { wrapper });
    await act(() =>
      connect.result.current.mutateAsync({
        provider: "xendit",
        secret_key: "xnd_1",
        callback_token: "cb",
      })
    );
    expect(qc.getQueryData(["shop", "s1", "payment-account"])).toEqual({
      available: true,
      account: PAYMENT_ACCOUNT,
    });
    apiData.mockResolvedValue(null);
    const disconnect = renderHook(() => useDisconnectPaymentAccount(), { wrapper });
    await act(() => disconnect.result.current.mutateAsync());
    expect(qc.getQueryData(["shop", "s1", "payment-account"])).toEqual({
      available: true,
      account: null,
    });
  });
});

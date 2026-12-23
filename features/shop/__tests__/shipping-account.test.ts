import { ApiError } from "@mono/auth";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { contractKeys, contractNullableKeys, nullableKeys } from "@/test-utils/contract";
import { COURIER_RATE, SHIPPING_ACCOUNT, SHIPPING_SETTINGS } from "@/test-utils/fixtures/shop";
import { shopQueryWrapper } from "@/test-utils/query";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));

const { shippingSettingsSchema, tryCourierResultSchema } = await import("../schema");
const actions = await import("../actions/shipping-account.actions");
const { useConnectShipping, useShippingAccount } = await import("../hooks/use-shipping-account");

const PATH = "/v1/shop/shipping-account";
const CONNECTED = { ...SHIPPING_SETTINGS, account: SHIPPING_ACCOUNT };
const DETAILS = { couriers: ["jne"], pickup: SHIPPING_ACCOUNT.pickup };

describe("shipping account data", () => {
  beforeEach(() => vi.clearAllMocks());

  it("mirrors the API", () => {
    expect(Object.keys(shippingSettingsSchema.shape).sort()).toEqual(contractKeys(PATH, "get"));
    expect(nullableKeys(shippingSettingsSchema)).toEqual(contractNullableKeys(PATH, "get"));
    expect(Object.keys(tryCourierResultSchema.shape).sort()).toEqual(
      contractKeys(`${PATH}/try`, "post")
    );
    expect(shippingSettingsSchema.parse(CONNECTED)).toEqual(CONNECTED);
  });

  it("reads the account, and reports 503 as unavailable", async () => {
    apiData.mockResolvedValue(CONNECTED);
    expect(await actions.getShippingAccountAction()).toEqual({
      available: true,
      settings: CONNECTED,
    });
    apiData.mockRejectedValue(new ApiError("Belum tersedia", 503, 503));
    expect(await actions.getShippingAccountAction()).toEqual({ available: false });
    apiData.mockRejectedValue(new ApiError("Terjadi kesalahan", 500, 500));
    await expect(actions.getShippingAccountAction()).rejects.toThrow("Terjadi kesalahan");
  });

  it("calls the API for each change", async () => {
    apiData.mockResolvedValue(CONNECTED);
    await actions.connectShippingAction({ api_key: "k", ...DETAILS });
    await actions.updateShippingAction(DETAILS);
    await actions.disconnectShippingAction();
    await actions.checkShippingAction();
    await actions.updateBiteshipPlanAction({ biteship_plan: "grow" });
    await actions.checkQuotaAction();
    apiData.mockResolvedValue({ rates: [COURIER_RATE], booking: null });
    expect(await actions.tryCourierAction({ postal_code: "12810" })).toEqual({
      ok: true,
      data: { rates: [COURIER_RATE], booking: null },
    });
    expect(apiData.mock.calls.map(([path, init]) => [path, init.method, init.body])).toEqual([
      [PATH, "PUT", JSON.stringify({ api_key: "k", ...DETAILS })],
      [PATH, "PATCH", JSON.stringify(DETAILS)],
      [PATH, "DELETE", undefined],
      [`${PATH}/check`, "POST", undefined],
      [PATH, "PATCH", '{"biteship_plan":"grow"}'],
      [`${PATH}/quota-check`, "POST", undefined],
      [`${PATH}/try`, "POST", '{"postal_code":"12810"}'],
    ]);
  });

  it("caches under the shop, stores what a change returns and asks orders again", async () => {
    apiData.mockResolvedValue(SHIPPING_SETTINGS);
    const { qc, wrapper } = shopQueryWrapper();
    const { result } = renderHook(() => useShippingAccount(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const invalidate = vi.spyOn(qc, "invalidateQueries");
    apiData.mockResolvedValue(CONNECTED);
    const connect = renderHook(() => useConnectShipping(), { wrapper });
    await act(() => connect.result.current.mutateAsync({ api_key: "k", ...DETAILS }));
    expect(qc.getQueryData(["shop", "s1", "shipping-account"])).toEqual({
      available: true,
      settings: CONNECTED,
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["shop", "s1", "orders"] });
  });
});

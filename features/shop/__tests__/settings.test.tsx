import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { contractKeys } from "@/test-utils/contract";
import { SETTINGS } from "@/test-utils/fixtures/shop";
import { shopQueryWrapper } from "@/test-utils/query";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));

const { shopSettingsSchema, normalizeDomain } = await import("../schema");
const { getShopSettingsAction, updateShopSettingsAction } = await import("../actions/shop.actions");
const { useShopSettings, useUpdateShopSettings } = await import("../hooks/use-shop-settings");

describe("shop settings data", () => {
  beforeEach(() => vi.clearAllMocks());

  it("mirrors the API", () => {
    expect(Object.keys(shopSettingsSchema.shape).sort()).toEqual(
      contractKeys("/v1/shop/settings", "get")
    );
    expect(shopSettingsSchema.parse(SETTINGS)).toEqual(SETTINGS);
  });

  it("reads an answer from an API that does not say why a shop is closed", () => {
    const { suspended_reason, suspended_at, ...older } = SETTINGS;
    expect(shopSettingsSchema.parse(older)).toMatchObject({
      suspended_reason: null,
      suspended_at: null,
    });
  });

  it("reads and patches the settings", async () => {
    apiData.mockResolvedValue(SETTINGS);
    await getShopSettingsAction();
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual(["/v1/shop/settings", { method: "GET" }]);
    apiData.mockClear();
    expect(await updateShopSettingsAction({ name: "Baru" })).toEqual({ ok: true, data: SETTINGS });
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual([
      "/v1/shop/settings",
      { method: "PATCH", body: '{"name":"Baru"}' },
    ]);
  });

  it("caches under the shop and stores what a save returns", async () => {
    apiData.mockResolvedValue(SETTINGS);
    const { qc, wrapper } = shopQueryWrapper();
    const { result } = renderHook(() => useShopSettings(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(qc.getQueryData(["shop", "s1", "settings"])).toEqual(SETTINGS);
    apiData.mockResolvedValue({ ...SETTINGS, name: "Baru" });
    const save = renderHook(() => useUpdateShopSettings(), { wrapper });
    await act(() => save.result.current.mutateAsync({ name: "Baru" }));
    expect(qc.getQueryData<typeof SETTINGS>(["shop", "s1", "settings"])?.name).toBe("Baru");
  });

  it.each([
    ["", null],
    ["  ", null],
    [" Toko.Contoh.ID ", "toko.contoh.id"],
  ])("normalizes the domain %j → %j", (input, out) => {
    expect(normalizeDomain(input)).toBe(out);
  });
});

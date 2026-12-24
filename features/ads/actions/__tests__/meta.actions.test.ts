import { ApiError } from "@mono/auth";
import { beforeEach, describe, expect, it, vi } from "vitest";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));

const {
  completeMetaAction,
  connectMetaAction,
  disconnectMetaAction,
  getMetaAccountsAction,
  getMetaStatusAction,
  pickMetaAccountAction,
} = await import("../meta.actions");

describe("meta actions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("reads the status and the accounts", async () => {
    apiData.mockResolvedValue({ available: true });
    expect(await getMetaStatusAction()).toEqual({ available: true });
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual(["/v1/ads/meta", { method: "GET" }]);
    await getMetaAccountsAction();
    expect(apiData.mock.calls[1][0]).toBe("/v1/ads/meta/accounts");
  });

  it("treats a 503 (no key box) as no status", async () => {
    apiData.mockRejectedValue(new ApiError("x", 503));
    expect(await getMetaStatusAction()).toBeNull();
  });

  it("rethrows other errors", async () => {
    apiData.mockRejectedValue(new ApiError("x", 500));
    await expect(getMetaStatusAction()).rejects.toThrow();
  });

  it("starts the connection", async () => {
    apiData.mockResolvedValue({ url: "https://meta.test/auth" });
    expect(await connectMetaAction()).toEqual({
      ok: true,
      data: { url: "https://meta.test/auth" },
    });
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual(["/v1/ads/meta/connect", { method: "POST" }]);
  });

  it("completes with only the code and state", async () => {
    apiData.mockResolvedValue({ result: "pick" });
    await completeMetaAction({ code: "c", state: "s", extra: 1 } as never);
    const [path, init] = apiData.mock.calls[0];
    expect(path).toBe("/v1/ads/meta/complete");
    expect(JSON.parse(init.body)).toEqual({ code: "c", state: "s" });
  });

  it("picks an account and disconnects", async () => {
    apiData.mockResolvedValue({});
    await pickMetaAccountAction("act_1");
    expect(apiData.mock.calls[0][0]).toBe("/v1/ads/meta/account");
    expect(apiData.mock.calls[0][1].method).toBe("PUT");
    expect(JSON.parse(apiData.mock.calls[0][1].body)).toEqual({ ad_account_id: "act_1" });
    await disconnectMetaAction();
    expect(apiData.mock.calls[1].slice(0, 2)).toEqual(["/v1/ads/meta", { method: "DELETE" }]);
  });
});

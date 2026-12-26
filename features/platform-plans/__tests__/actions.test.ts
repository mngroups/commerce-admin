import { ApiError } from "@mono/auth";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CHANGES, MULAI } from "@/test-utils/fixtures/platform-plans";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));

const actions = await import("../actions/platform-plans.actions");

describe("platform plan actions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("reads one plan, and answers null for an unknown one", async () => {
    apiData.mockResolvedValue(MULAI);
    expect(await actions.getPlanAction("mulai")).toEqual(MULAI);
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual([
      "/v1/platform/plans/mulai",
      { method: "GET" },
    ]);
    apiData.mockRejectedValue(new ApiError("Paket tidak ditemukan", 404));
    expect(await actions.getPlanAction("mulai")).toBeNull();
    apiData.mockRejectedValue(new ApiError("Rusak", 500));
    await expect(actions.getPlanAction("mulai")).rejects.toThrow("Rusak");
  });

  it("reads the history and saves a patch, keeping null values", async () => {
    apiData.mockResolvedValue({ items: CHANGES });
    expect(await actions.listPlanChangesAction("mulai")).toEqual(CHANGES);
    apiData.mockResolvedValue(MULAI);
    const body = { annual_price: null, expected_updated_at: MULAI.updated_at };
    expect(await actions.updatePlanAction("mulai", body)).toEqual({ ok: true, data: MULAI });
    expect(apiData.mock.calls.map((c) => c.slice(0, 2))).toEqual([
      ["/v1/platform/plans/mulai/changes", { method: "GET" }],
      ["/v1/platform/plans/mulai", { method: "PATCH", body: JSON.stringify(body) }],
    ]);
  });
});

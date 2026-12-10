import { beforeEach, describe, expect, it, vi } from "vitest";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));

const { getDashboardAction } = await import("../dashboard.actions");

describe("dashboard actions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("reads the dashboard", async () => {
    apiData.mockResolvedValue({ orders_today: 1 });
    expect(await getDashboardAction()).toEqual({ orders_today: 1 });
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual(["/v1/dashboard", { method: "GET" }]);
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));

const actions = await import("../vouchers.actions");

describe("voucher actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiData.mockResolvedValue({ id: "vc1" });
  });
  const call = () => apiData.mock.calls[0].slice(0, 2);

  it("lists a page", async () => {
    await actions.listVouchersAction({ page: 2, page_size: 20 });
    expect(call()).toEqual(["/v1/vouchers", { method: "GET", params: { page: 2, page_size: 20 } }]);
  });

  it("creates and patches", async () => {
    expect(await actions.createVoucherAction({ code: "A1B" } as never)).toEqual({
      ok: true,
      data: { id: "vc1" },
    });
    expect(call()).toEqual(["/v1/vouchers", { method: "POST", body: '{"code":"A1B"}' }]);
    apiData.mockClear();
    await actions.updateVoucherAction("v/1", { active: false });
    expect(call()).toEqual(["/v1/vouchers/v%2F1", { method: "PATCH", body: '{"active":false}' }]);
  });
});

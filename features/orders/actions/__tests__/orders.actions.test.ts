import { beforeEach, describe, expect, it, vi } from "vitest";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));

const actions = await import("../orders.actions");

describe("order actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiData.mockResolvedValue({ id: "o1" });
  });
  const call = () => apiData.mock.calls[0].slice(0, 2);

  it("lists with filters and reads one order", async () => {
    await actions.listOrdersAction({ page: 1, page_size: 20, status: "paid", channel_id: "ch1" });
    expect(call()).toEqual([
      "/v1/orders",
      { method: "GET", params: { page: 1, page_size: 20, status: "paid", channel_id: "ch1" } },
    ]);
    apiData.mockClear();
    await actions.getOrderAction("o/1");
    expect(call()).toEqual(["/v1/orders/o%2F1", { method: "GET" }]);
  });

  it.each([
    [
      "confirm",
      () => actions.confirmPaymentAction("o1"),
      "/v1/orders/o1/confirm-payment",
      undefined,
    ],
    [
      "ship",
      () => actions.shipOrderAction("o1", { courier: "JNE", tracking_number: "JP123" }),
      "/v1/orders/o1/ship",
      { courier: "JNE", tracking_number: "JP123" },
    ],
    ["complete", () => actions.completeOrderAction("o1"), "/v1/orders/o1/complete", undefined],
    ["check", () => actions.checkPaymentAction("o1"), "/v1/orders/o1/payment/check", undefined],
    [
      "cancel",
      () => actions.cancelOrderAction("o1", { reason: "Stok habis", refunded: true }),
      "/v1/orders/o1/cancel",
      { reason: "Stok habis", refunded: true },
    ],
    ["receive", () => actions.receiveReturnAction("o1"), "/v1/orders/o1/received", undefined],
    ["refund", () => actions.refundOrderAction("o1"), "/v1/orders/o1/refund", undefined],
    [
      "book",
      () => actions.bookCourierAction("o1", { courier_code: "jne", service_code: "reg" }),
      "/v1/orders/o1/courier",
      { courier_code: "jne", service_code: "reg" },
    ],
    [
      "link courier",
      () => actions.linkCourierAction("o1", "6a1b"),
      "/v1/orders/o1/courier/link",
      { external_id: "6a1b" },
    ],
    [
      "check courier",
      () => actions.checkCourierAction("o1"),
      "/v1/orders/o1/courier/check",
      undefined,
    ],
  ])("%s posts to its endpoint", async (_n, run, path, body) => {
    expect(await run()).toEqual({ ok: true, data: { id: "o1" } });
    const [p, init] = call();
    expect(p).toBe(path);
    expect(init.method).toBe("POST");
    expect(init.body === undefined ? undefined : JSON.parse(init.body)).toEqual(body);
  });

  it("reads courier prices and cancels a courier", async () => {
    await actions.getCourierRatesAction("o1");
    expect(call()).toEqual(["/v1/orders/o1/courier/rates", { method: "GET" }]);
    apiData.mockClear();
    expect(await actions.cancelCourierAction("o1")).toEqual({ ok: true, data: { id: "o1" } });
    expect(call()).toEqual(["/v1/orders/o1/courier", { method: "DELETE" }]);
  });

  it("keeps the API's refusal message", async () => {
    const { ApiError } = await import("@mono/auth");
    apiData.mockRejectedValue(new ApiError("Stok habis: kembalikan dana", 409, 409));
    expect(await actions.confirmPaymentAction("o1")).toMatchObject({
      ok: false,
      error: { message: "Stok habis: kembalikan dana", status: 409 },
    });
  });
});

import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fail, ok, shopQueryWrapper } from "@/test-utils/query";

const actions = {
  listOrdersAction: vi.fn(),
  getOrderAction: vi.fn(),
  confirmPaymentAction: vi.fn(),
  shipOrderAction: vi.fn(),
  completeOrderAction: vi.fn(),
  cancelOrderAction: vi.fn(),
};
vi.mock("../../actions/orders.actions", () => actions);
const toastError = vi.fn();
vi.mock("@/lib/toast", () => ({ toast: { error: toastError, success: vi.fn() } }));

const hooks = await import("../use-orders");

describe("order hooks", () => {
  beforeEach(() => vi.clearAllMocks());

  it("keys orders under the shop", async () => {
    actions.listOrdersAction.mockResolvedValue({ items: [], total: 0 });
    actions.getOrderAction.mockResolvedValue({ id: "o1" });
    const { qc, wrapper } = shopQueryWrapper();
    const params = { page: 1, page_size: 20 };
    const list = renderHook(() => hooks.useOrders(params), { wrapper });
    const one = renderHook(() => hooks.useOrder("o1"), { wrapper });
    await waitFor(() =>
      expect(list.result.current.isSuccess && one.result.current.isSuccess).toBe(true)
    );
    expect(qc.getQueryData(["shop", "s1", "orders", "list", params])).toBeDefined();
    expect(qc.getQueryData(["shop", "s1", "orders", "detail", "o1"])).toEqual({ id: "o1" });
  });

  it("refreshes the order and the dashboard even when the API refuses", async () => {
    actions.confirmPaymentAction.mockResolvedValue(fail("Stok habis: kembalikan dana", 409));
    const { qc, wrapper } = shopQueryWrapper();
    qc.setQueryData(["shop", "s1", "orders", "detail", "o1"], { id: "o1" });
    qc.setQueryData(["shop", "s1", "dashboard"], { orders_today: 1 });
    const { result } = renderHook(() => hooks.useOrderAction(), { wrapper });
    await act(() => result.current.mutateAsync({ id: "o1", kind: "confirm" }).catch(() => {}));
    expect(toastError).toHaveBeenCalledWith("Stok habis: kembalikan dana");
    expect(qc.getQueryState(["shop", "s1", "orders", "detail", "o1"])?.isInvalidated).toBe(true);
    expect(qc.getQueryState(["shop", "s1", "dashboard"])?.isInvalidated).toBe(true);
  });

  it.each([
    [{ id: "o1", kind: "confirm" }, "confirmPaymentAction", ["o1"]],
    [{ id: "o1", kind: "complete" }, "completeOrderAction", ["o1"]],
    [
      { id: "o1", kind: "ship", body: { tracking_number: "JP1" } },
      "shipOrderAction",
      ["o1", { tracking_number: "JP1" }],
    ],
    [
      { id: "o1", kind: "cancel", body: { reason: "x", refunded: false } },
      "cancelOrderAction",
      ["o1", { reason: "x", refunded: false }],
    ],
  ] as const)("runs %j through its action", async (vars, action, args) => {
    actions[action].mockResolvedValue(ok({ id: "o1" }));
    const { wrapper } = shopQueryWrapper();
    const { result } = renderHook(() => hooks.useOrderAction(), { wrapper });
    await act(() => result.current.mutateAsync(vars as never));
    expect(actions[action]).toHaveBeenCalledWith(...args);
  });
});

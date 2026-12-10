import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fail, ok, shopQueryWrapper } from "@/test-utils/query";

const actions = {
  listCustomersAction: vi.fn(),
  getCustomerAction: vi.fn(),
  updateCustomerNoteAction: vi.fn(),
};
vi.mock("../../actions/customers.actions", () => actions);
const toastError = vi.fn();
vi.mock("@/lib/toast", () => ({ toast: { error: toastError, success: vi.fn() } }));

const hooks = await import("../use-customers");

describe("customer hooks", () => {
  beforeEach(() => vi.clearAllMocks());

  it("keys customers under the shop and refreshes after a note", async () => {
    actions.listCustomersAction.mockResolvedValue({ items: [], total: 0 });
    actions.getCustomerAction.mockResolvedValue({ buyer_id: "b1" });
    actions.updateCustomerNoteAction.mockResolvedValue(ok({ buyer_id: "b1" }));
    const { qc, wrapper } = shopQueryWrapper();
    const params = { page: 1, page_size: 20 };
    const list = renderHook(() => hooks.useCustomers(params), { wrapper });
    const one = renderHook(() => hooks.useCustomer("b1"), { wrapper });
    await waitFor(() =>
      expect(list.result.current.isSuccess && one.result.current.isSuccess).toBe(true)
    );
    expect(qc.getQueryData(["shop", "s1", "customers", "list", params])).toBeDefined();
    expect(qc.getQueryData(["shop", "s1", "customers", "detail", "b1"])).toEqual({
      buyer_id: "b1",
    });
    const { result } = renderHook(() => hooks.useUpdateCustomerNote(), { wrapper });
    await act(() => result.current.mutateAsync({ buyerId: "b1", note: "VIP" }));
    expect(actions.updateCustomerNoteAction).toHaveBeenCalledWith("b1", "VIP");
    await waitFor(() => expect(actions.getCustomerAction).toHaveBeenCalledTimes(2));
  });

  it("toasts a refusal as-is", async () => {
    actions.updateCustomerNoteAction.mockResolvedValue(fail("Catatan terlalu panjang", 422));
    const { wrapper } = shopQueryWrapper();
    const { result } = renderHook(() => hooks.useUpdateCustomerNote(), { wrapper });
    await act(() => result.current.mutateAsync({ buyerId: "b1", note: "x" }).catch(() => {}));
    expect(toastError).toHaveBeenCalledWith("Catatan terlalu panjang");
  });
});

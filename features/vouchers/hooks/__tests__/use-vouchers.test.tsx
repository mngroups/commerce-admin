import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fail, ok, shopQueryWrapper } from "@/test-utils/query";

const actions = {
  listVouchersAction: vi.fn(),
  createVoucherAction: vi.fn(),
  updateVoucherAction: vi.fn(),
};
vi.mock("../../actions/vouchers.actions", () => actions);
const toastError = vi.fn();
vi.mock("@/lib/toast", () => ({ toast: { error: toastError, success: vi.fn() } }));

const hooks = await import("../use-vouchers");

describe("voucher hooks", () => {
  beforeEach(() => vi.clearAllMocks());

  it("keys the list under the shop and refreshes it after a save", async () => {
    actions.listVouchersAction.mockResolvedValue({ items: [], total: 0 });
    actions.updateVoucherAction.mockResolvedValue(ok({ id: "vc1" }));
    const { qc, wrapper } = shopQueryWrapper();
    const params = { page: 1, page_size: 20 };
    const list = renderHook(() => hooks.useVouchers(params), { wrapper });
    await waitFor(() => expect(list.result.current.isSuccess).toBe(true));
    expect(qc.getQueryData(["shop", "s1", "vouchers", params])).toBeDefined();
    const { result } = renderHook(() => hooks.useUpdateVoucher(), { wrapper });
    await act(() => result.current.mutateAsync({ id: "vc1", body: { active: false } }));
    expect(actions.updateVoucherAction).toHaveBeenCalledWith("vc1", { active: false });
    await waitFor(() => expect(actions.listVouchersAction).toHaveBeenCalledTimes(2));
  });

  it("toasts the API's refusal as-is", async () => {
    actions.createVoucherAction.mockResolvedValue(fail("Kode voucher sudah dipakai", 409));
    const { wrapper } = shopQueryWrapper();
    const { result } = renderHook(() => hooks.useCreateVoucher(), { wrapper });
    await act(() => result.current.mutateAsync({ code: "HEMAT10" } as never).catch(() => {}));
    expect(toastError).toHaveBeenCalledWith("Kode voucher sudah dipakai");
  });
});

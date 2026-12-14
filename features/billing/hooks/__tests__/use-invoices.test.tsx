import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { INVOICE } from "@/test-utils/fixtures/invoice";
import { shopQueryWrapper } from "@/test-utils/query";

const actions = { listInvoicesAction: vi.fn(), getInvoiceAction: vi.fn() };
vi.mock("../../actions/billing.actions", () => actions);

const hooks = await import("../use-invoices");

describe("invoice hooks", () => {
  beforeEach(() => vi.clearAllMocks());

  it("keys the list under the shop", async () => {
    actions.listInvoicesAction.mockResolvedValue({ items: [INVOICE], total: 1 });
    const { qc, wrapper } = shopQueryWrapper();
    const params = { page: 1, page_size: 20 };
    const { result } = renderHook(() => hooks.useInvoices(params), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(qc.getQueryData(["shop", "s1", hooks.INVOICES_KEY, params])).toEqual({
      items: [INVOICE],
      total: 1,
    });
  });

  it("loads one invoice only when given an id", async () => {
    actions.getInvoiceAction.mockResolvedValue(INVOICE);
    const { qc, wrapper } = shopQueryWrapper();
    const idle = renderHook(() => hooks.useInvoice(null), { wrapper });
    expect(idle.result.current.fetchStatus).toBe("idle");
    expect(actions.getInvoiceAction).not.toHaveBeenCalled();
    const { result } = renderHook(() => hooks.useInvoice("inv1"), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual(INVOICE));
    expect(actions.getInvoiceAction).toHaveBeenCalledWith("inv1");
    expect(qc.getQueryData(["shop", "s1", hooks.INVOICES_KEY, "detail", "inv1"])).toEqual(INVOICE);
  });
});

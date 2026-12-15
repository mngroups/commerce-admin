import { renderHook, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { INVOICE } from "@/test-utils/fixtures/invoice";
import { ATTENTION } from "@/test-utils/fixtures/platform-billing";
import { shopQueryWrapper } from "@/test-utils/query";

const actions = {
  listPlatformInvoicesAction: vi.fn(),
  getPlatformInvoiceAction: vi.fn(),
  getAttentionAction: vi.fn(),
  buildDraftsAction: vi.fn(),
  addAdjustmentAction: vi.fn(),
  deleteLineAction: vi.fn(),
  issueInvoiceAction: vi.fn(),
  voidInvoiceAction: vi.fn(),
};
vi.mock("../../actions/platform-billing.actions", () => actions);

const hooks = await import("../use-platform-invoices");
const key = (...rest: unknown[]) => ["shop", "s1", hooks.PLATFORM_INVOICES_KEY, ...rest];

it("re-reads a cached invoice and the attention list, whatever the app's staleTime", async () => {
  const paid = { ...INVOICE, status: "paid" as const };
  const none = { trials_ended: [], overdue: [] };
  actions.getPlatformInvoiceAction.mockResolvedValue(paid);
  actions.getAttentionAction.mockResolvedValue(none);
  const { qc, wrapper } = shopQueryWrapper();
  qc.setDefaultOptions({ queries: { staleTime: 300_000, retry: false } });
  qc.setQueryData(key("detail", "inv1"), INVOICE);
  qc.setQueryData(key("attention"), ATTENTION);
  const invoice = renderHook(() => hooks.usePlatformInvoice("inv1"), { wrapper });
  const attention = renderHook(() => hooks.useAttention(), { wrapper });
  await waitFor(() => expect(invoice.result.current.data).toEqual(paid));
  await waitFor(() => expect(attention.result.current.data).toEqual(none));
});

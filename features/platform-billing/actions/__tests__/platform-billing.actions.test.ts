import { beforeEach, describe, expect, it, vi } from "vitest";

import { INVOICE } from "@/test-utils/fixtures/invoice";
import { ATTENTION } from "@/test-utils/fixtures/platform-billing";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));

const actions = await import("../platform-billing.actions");
const call = () => apiData.mock.calls[0].slice(0, 2);

describe("platform billing actions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lists invoices with filters and reads one", async () => {
    apiData.mockResolvedValue({ items: [INVOICE], total: 1 });
    await actions.listPlatformInvoicesAction({
      page: 2,
      page_size: 20,
      status: "draft",
      period: "2026-12",
    });
    expect(call()).toEqual([
      "/v1/platform/billing/invoices",
      { method: "GET", params: { page: 2, page_size: 20, status: "draft", period: "2026-12" } },
    ]);
    apiData.mockClear();
    apiData.mockResolvedValue(INVOICE);
    await actions.getPlatformInvoiceAction("inv1");
    expect(call()).toEqual(["/v1/platform/billing/invoices/inv1", { method: "GET" }]);
  });

  it("reads the attention lists and builds drafts", async () => {
    apiData.mockResolvedValue(ATTENTION);
    expect(await actions.getAttentionAction()).toEqual(ATTENTION);
    expect(call()).toEqual(["/v1/platform/billing/attention", { method: "GET" }]);
    apiData.mockClear();
    apiData.mockResolvedValue({ created: 2, updated: 1, skipped: 0 });
    expect(await actions.buildDraftsAction()).toEqual({
      ok: true,
      data: { created: 2, updated: 1, skipped: 0 },
    });
    expect(call()).toEqual(["/v1/platform/billing/drafts", { method: "POST", body: "{}" }]);
  });

  it("adds and deletes an adjustment, issues and voids", async () => {
    apiData.mockResolvedValue(INVOICE);
    await actions.addAdjustmentAction("inv1", { description: "Diskon", amount: -50000 });
    expect(call()).toEqual([
      "/v1/platform/billing/invoices/inv1/lines",
      { method: "POST", body: '{"description":"Diskon","amount":-50000}' },
    ]);
    apiData.mockClear();
    await actions.deleteLineAction("inv1", "line9");
    expect(call()).toEqual([
      "/v1/platform/billing/invoices/inv1/lines/line9",
      { method: "DELETE" },
    ]);
    apiData.mockClear();
    await actions.issueInvoiceAction("inv1");
    expect(call()).toEqual(["/v1/platform/billing/invoices/inv1/issue", { method: "POST" }]);
    apiData.mockClear();
    await actions.voidInvoiceAction("inv1");
    expect(call()).toEqual(["/v1/platform/billing/invoices/inv1/void", { method: "POST" }]);
  });
});

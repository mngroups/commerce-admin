import { beforeEach, describe, expect, it, vi } from "vitest";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));

const actions = await import("../billing.actions");

describe("billing actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiData.mockResolvedValue({ id: "inv1" });
  });
  const call = () => apiData.mock.calls[0].slice(0, 2);

  it("lists a page of the shop's invoices", async () => {
    expect(await actions.listInvoicesAction({ page: 2, page_size: 20 })).toEqual({ id: "inv1" });
    expect(call()).toEqual([
      "/v1/shop/billing/invoices",
      { method: "GET", params: { page: 2, page_size: 20 } },
    ]);
  });

  it("gets one invoice, escaping its id", async () => {
    await actions.getInvoiceAction("a/b");
    expect(call()).toEqual(["/v1/shop/billing/invoices/a%2Fb", { method: "GET" }]);
  });

  it("pays one invoice: the API renews its link", async () => {
    await actions.payInvoiceAction("a/b");
    expect(call()).toEqual(["/v1/shop/billing/invoices/a%2Fb/pay", { method: "POST" }]);
  });
});

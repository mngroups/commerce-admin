import { beforeEach, describe, expect, it, vi } from "vitest";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));

const actions = await import("../customers.actions");

describe("customer actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiData.mockResolvedValue({ buyer_id: "b1" });
  });
  const call = () => apiData.mock.calls[0].slice(0, 2);

  it("lists, reads and saves the note", async () => {
    await actions.listCustomersAction({ page: 1, page_size: 20, search: "budi" });
    expect(call()).toEqual([
      "/v1/customers",
      { method: "GET", params: { page: 1, page_size: 20, search: "budi" } },
    ]);
    apiData.mockClear();
    await actions.getCustomerAction("b/1");
    expect(call()).toEqual(["/v1/customers/b%2F1", { method: "GET" }]);
    apiData.mockClear();
    expect(await actions.updateCustomerNoteAction("b1", "VIP")).toEqual({
      ok: true,
      data: { buyer_id: "b1" },
    });
    expect(call()).toEqual(["/v1/customers/b1", { method: "PATCH", body: '{"note":"VIP"}' }]);
  });
});

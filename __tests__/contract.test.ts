import { describe, expect, it } from "vitest";

import { contractKeys } from "@/test-utils/contract";

describe("contractKeys", () => {
  it("reads the data keys of a response", () => {
    expect(contractKeys("/v1/dashboard", "get")).toEqual([
      "awaiting_payment",
      "orders_today",
      "ready_to_ship",
      "revenue_by_channel",
      "revenue_month",
    ]);
  });

  it("reads the item keys of a list response", () => {
    expect(contractKeys("/v1/shop/channels", "get", "items")).toEqual([
      "id",
      "name",
      "status",
      "stock_buffer",
      "type",
    ]);
  });

  it("throws for an unknown operation", () => {
    expect(() => contractKeys("/v1/nope", "get")).toThrow("/v1/nope");
  });
});

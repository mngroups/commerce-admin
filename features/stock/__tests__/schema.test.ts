import { describe, expect, it } from "vitest";

import { contractKeys } from "@/test-utils/contract";

import { stockLevelRowSchema } from "../schema";

describe("stock schemas mirror the API", () => {
  it("stock level row", () => {
    expect(Object.keys(stockLevelRowSchema.shape).sort()).toEqual(
      contractKeys("/v1/stock/levels", "get", "items")
    );
  });
});

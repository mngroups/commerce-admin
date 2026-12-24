import { describe, expect, it } from "vitest";

import { contractKeys, contractNullableKeys, nullableKeys } from "@/test-utils/contract";

import { myShopSchema, myShopsSchema } from "../schema";

describe("shop list schema mirrors the API", () => {
  it("GET /v1/shop/mine", () => {
    expect(Object.keys(myShopsSchema.shape).sort()).toEqual(contractKeys("/v1/shop/mine", "get"));
    expect(Object.keys(myShopSchema.shape).sort()).toEqual(
      contractKeys("/v1/shop/mine", "get", "items")
    );
    expect(nullableKeys(myShopSchema)).toEqual(
      contractNullableKeys("/v1/shop/mine", "get", "items")
    );
  });
});

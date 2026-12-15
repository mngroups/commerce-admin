import { describe, expect, it } from "vitest";

import { contractKeys } from "@/test-utils/contract";
import { LOCATION } from "@/test-utils/fixtures/location";

import { shopAddressSchema, shopLocationSchema } from "../location-schema";

describe("shop location schema mirrors the API", () => {
  it("seller and operator reads", () => {
    const keys = Object.keys(shopLocationSchema.shape).sort();
    expect(keys).toEqual(contractKeys("/v1/shop/location", "get"));
    expect(keys).toEqual(contractKeys("/v1/platform/shops/{id}/location", "get"));
    expect(Object.keys(shopAddressSchema.shape).sort()).toEqual(
      ["city", "district", "line1", "note", "postal_code", "province"].sort()
    );
    expect(shopLocationSchema.parse(LOCATION)).toEqual(LOCATION);
  });
});

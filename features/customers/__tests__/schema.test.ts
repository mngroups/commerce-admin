import { describe, expect, it } from "vitest";

import { contractKeys } from "@/test-utils/contract";
import { CUSTOMER } from "@/test-utils/fixtures/customer";

import { customerDetailSchema, customerSchema } from "../schema";

describe("customer schemas mirror the API", () => {
  it("list item and detail", () => {
    expect(Object.keys(customerSchema.shape).sort()).toEqual(
      contractKeys("/v1/customers", "get", "items")
    );
    expect(Object.keys(customerDetailSchema.shape).sort()).toEqual(
      contractKeys("/v1/customers/{buyerId}", "get")
    );
    expect(customerDetailSchema.parse(CUSTOMER)).toEqual(CUSTOMER);
  });
});

import { describe, expect, it } from "vitest";

import { contractKeys, contractNullableKeys, nullableKeys } from "@/test-utils/contract";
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

  it("accepts null where the API may answer null, like the email of a phone-only buyer", () => {
    expect(nullableKeys(customerSchema)).toEqual(
      contractNullableKeys("/v1/customers", "get", "items")
    );
    expect(nullableKeys(customerDetailSchema)).toEqual(
      contractNullableKeys("/v1/customers/{buyerId}", "get")
    );
  });
});

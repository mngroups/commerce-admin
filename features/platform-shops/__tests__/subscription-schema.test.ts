import { describe, expect, it } from "vitest";

import { contractKeys } from "@/test-utils/contract";
import { PLANS, SUBSCRIPTION } from "@/test-utils/fixtures/plan";

import {
  planListSchema,
  planSchema,
  setupInvoiceResultSchema,
  subscriptionSchema,
} from "../subscription-schema";

/** Read before the API sends them: not in the contract yet. */
const AHEAD = ["credit_balance", "ends_at"];

describe("subscription and plan schemas mirror the API", () => {
  it("subscription", () => {
    const keys = Object.keys(subscriptionSchema.shape)
      .filter((key) => !AHEAD.includes(key))
      .sort();
    expect(keys).toEqual(contractKeys("/v1/platform/shops/{id}/subscription", "get"));
    expect(keys).toEqual(contractKeys("/v1/platform/shops/{id}/subscription", "post"));
    expect(keys).toEqual(contractKeys("/v1/platform/shops/{id}/subscription", "patch"));
    expect(subscriptionSchema.parse(SUBSCRIPTION)).toEqual(SUBSCRIPTION);
  });

  it("accepts a subscription being prepared", () => {
    expect(subscriptionSchema.parse({ ...SUBSCRIPTION, status: "setup" }).status).toBe("setup");
  });

  it("reads an API without setup, with no setup state and never opened", () => {
    const { setup_state, opened_at, opened_unpaid, ...old } = SUBSCRIPTION;
    const parsed = subscriptionSchema.parse(old);
    expect(parsed.setup_state).toBeUndefined();
    expect(parsed).toMatchObject({ opened_at: null, opened_unpaid: null });
  });

  it("reads today's API, which has no end date and no credit", () => {
    const { ends_at, credit_balance, ...old } = SUBSCRIPTION;
    expect(subscriptionSchema.parse(old)).toMatchObject({ ends_at: null, credit_balance: 0 });
  });

  it("reads an end date, credit and an active subscription without a period end", () => {
    const next = {
      status: "active",
      current_period_end: null,
      ends_at: "2027-12-31T16:59:59.000Z",
      credit_balance: 149166,
    };
    expect(subscriptionSchema.parse({ ...SUBSCRIPTION, ...next })).toMatchObject(next);
  });

  it("a setup bill answers its drafts and the state", () => {
    const keys = Object.keys(setupInvoiceResultSchema.shape).sort();
    expect(keys).toEqual(contractKeys("/v1/platform/shops/{id}/setup-invoice", "post"));
    expect(
      Object.keys(subscriptionSchema.shape)
        .filter((key) => !AHEAD.includes(key))
        .sort()
    ).toEqual(contractKeys("/v1/platform/shops/{id}/open", "post"));
  });

  it("plans", () => {
    expect(Object.keys(planSchema.shape).sort()).toEqual(
      contractKeys("/v1/platform/plans", "get", "items")
    );
    expect(Object.keys(planListSchema.shape).sort()).toEqual(
      contractKeys("/v1/platform/plans", "get")
    );
    expect(planListSchema.parse({ items: PLANS })).toEqual({ items: PLANS });
  });
});

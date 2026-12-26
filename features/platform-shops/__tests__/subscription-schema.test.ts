import { describe, expect, it } from "vitest";

import { contractKeys } from "@/test-utils/contract";
import { PLANS, SUBSCRIPTION } from "@/test-utils/fixtures/plan";

import {
  planListSchema,
  planSchema,
  setupInvoiceResultSchema,
  subscriptionSchema,
} from "../subscription-schema";

describe("subscription and plan schemas mirror the API", () => {
  it("subscription", () => {
    const keys = Object.keys(subscriptionSchema.shape).sort();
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

  it("a setup bill answers its drafts and the state", () => {
    const keys = Object.keys(setupInvoiceResultSchema.shape).sort();
    expect(keys).toEqual(contractKeys("/v1/platform/shops/{id}/setup-invoice", "post"));
    expect(Object.keys(subscriptionSchema.shape).sort()).toEqual(
      contractKeys("/v1/platform/shops/{id}/open", "post")
    );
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

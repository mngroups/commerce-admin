import { describe, expect, it } from "vitest";

import { contractKeys } from "@/test-utils/contract";
import { INVOICE } from "@/test-utils/fixtures/invoice";
import { ATTENTION } from "@/test-utils/fixtures/platform-billing";

import {
  attentionSchema,
  draftResultSchema,
  platformInvoiceListSchema,
  platformInvoiceSchema,
} from "../schema";

describe("platform billing schemas mirror the API", () => {
  it("invoice list and detail", () => {
    const keys = Object.keys(platformInvoiceSchema.shape).sort();
    expect(keys).toEqual(contractKeys("/v1/platform/billing/invoices", "get", "items"));
    expect(keys).toEqual(contractKeys("/v1/platform/billing/invoices/{id}", "get"));
    expect(Object.keys(platformInvoiceListSchema.shape).sort()).toEqual(
      contractKeys("/v1/platform/billing/invoices", "get")
    );
    expect(platformInvoiceSchema.parse(INVOICE)).toEqual(INVOICE);
  });

  it("attention and draft build", () => {
    expect(Object.keys(attentionSchema.shape).sort()).toEqual(
      contractKeys("/v1/platform/billing/attention", "get")
    );
    expect(Object.keys(attentionSchema.shape.trials_ended.element.shape).sort()).toEqual(
      ["plan_code", "shop_id", "shop_name", "trial_ended_at"].sort()
    );
    expect(Object.keys(attentionSchema.shape.overdue.element.shape).sort()).toEqual(
      [
        "days_overdue",
        "due_at",
        "invoice_id",
        "kind",
        "number",
        "shop_id",
        "shop_name",
        "total",
      ].sort()
    );
    expect(attentionSchema.parse(ATTENTION)).toEqual(ATTENTION);
    expect(Object.keys(draftResultSchema.shape).sort()).toEqual(
      contractKeys("/v1/platform/billing/drafts", "post")
    );
  });
});

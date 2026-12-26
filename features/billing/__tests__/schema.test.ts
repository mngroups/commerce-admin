import { describe, expect, it } from "vitest";

import { contractKeys } from "@/test-utils/contract";
import { ADDON_INVOICE, INVOICE, UPFRONT_INVOICE } from "@/test-utils/fixtures/invoice";

import {
  canPay,
  hasPayLink,
  invoiceLineSchema,
  invoiceListSchema,
  invoiceSchema,
  invoiceStatus,
  LINE_KIND_LABELS,
  periodText,
  subjectText,
} from "../schema";

const NOW = Date.parse("2026-12-15T04:00:00Z");

describe("invoice schema mirrors the API", () => {
  it("list item and detail", () => {
    const keys = Object.keys(invoiceSchema.shape).sort();
    expect(keys).toEqual(contractKeys("/v1/shop/billing/invoices", "get", "items"));
    expect(keys).toEqual(contractKeys("/v1/shop/billing/invoices/{id}", "get"));
  });

  it("lines and list envelope", () => {
    expect(Object.keys(invoiceLineSchema.shape).sort()).toEqual(
      ["amount", "created_by", "description", "id", "kind", "quantity"].sort()
    );
    expect(Object.keys(invoiceListSchema.shape).sort()).toEqual(
      contractKeys("/v1/shop/billing/invoices", "get")
    );
    expect(invoiceSchema.parse(INVOICE)).toEqual(INVOICE);
  });
});

describe("invoiceStatus", () => {
  it("issued before its due date is unpaid", () => {
    expect(invoiceStatus(INVOICE, NOW)).toEqual({ label: "Belum dibayar", tone: "warning" });
  });

  it("issued past its due date is late", () => {
    expect(invoiceStatus({ ...INVOICE, due_at: "2026-12-14T00:00:00Z" }, NOW)).toEqual({
      label: "Terlambat",
      tone: "danger",
    });
  });

  it("issued without a due date is unpaid", () => {
    expect(invoiceStatus({ ...INVOICE, due_at: null }, NOW).label).toBe("Belum dibayar");
  });

  it("paid, void and draft", () => {
    expect(invoiceStatus({ status: "paid", due_at: "2026-12-01T00:00:00Z" }, NOW)).toEqual({
      label: "Lunas",
      tone: "success",
    });
    expect(invoiceStatus({ status: "void", due_at: null }, NOW)).toEqual({
      label: "Dibatalkan",
      tone: "default",
    });
    expect(invoiceStatus({ status: "draft", due_at: null }, NOW)).toEqual({
      label: "Draf",
      tone: "default",
    });
  });

  it("defaults to the current time", () => {
    expect(invoiceStatus({ status: "issued", due_at: "2000-01-01T00:00:00Z" }).label).toBe(
      "Terlambat"
    );
  });
});

describe("display helpers", () => {
  it("periodText reads a month in Indonesian", () => {
    expect(periodText("2026-12")).toBe("Des 2026");
    expect(periodText("2027-01")).toBe("Jan 2027");
  });

  it("labels every line kind", () => {
    expect(LINE_KIND_LABELS).toEqual({
      addon: "Add-on",
      subscription: "Langganan",
      setup: "Biaya setup",
      mall_fee: "Fee mall",
      adjustment: "Penyesuaian",
    });
  });
});

describe("subjectText", () => {
  it("names the month of a monthly invoice and the add-on of an add-on invoice", () => {
    expect(subjectText(INVOICE)).toBe("Des 2026");
    expect(subjectText(ADDON_INVOICE)).toBe("Setup Iklan Meta");
    expect(LINE_KIND_LABELS.addon).toBe("Add-on");
  });
});

describe("upfront invoices", () => {
  it("parses the kind", () => {
    expect(invoiceSchema.parse(UPFRONT_INVOICE)).toEqual(UPFRONT_INVOICE);
  });

  it("is named by its first setup line, else as an upfront invoice", () => {
    expect(subjectText(UPFRONT_INVOICE)).toBe("Biaya setup Omza Mulai");
    expect(subjectText({ ...UPFRONT_INVOICE, lines: [UPFRONT_INVOICE.lines[0]] })).toBe(
      "Tagihan di muka"
    );
  });
});

describe("canPay", () => {
  it("any issued invoice can be paid: the API renews its link", () => {
    expect(canPay({ status: "issued" })).toBe(true);
    expect(canPay({ status: "paid" })).toBe(false);
    expect(canPay({ status: "void" })).toBe(false);
  });

  it("an invoice without popup parses with popup null", () => {
    const { popup: _drop, ...rest } = INVOICE;
    expect(invoiceSchema.parse(rest).popup).toBeNull();
  });
});

describe("hasPayLink", () => {
  it("needs an issued invoice with an https link", () => {
    expect(hasPayLink({ status: "issued", payment_url: "https://pay.example/x" })).toBe(true);
    expect(hasPayLink({ status: "issued", payment_url: null })).toBe(false);
    expect(hasPayLink({ status: "issued", payment_url: "http://pay.example/x" })).toBe(false);
    expect(hasPayLink({ status: "paid", payment_url: "https://pay.example/x" })).toBe(false);
  });
});

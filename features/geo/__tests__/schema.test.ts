import { describe, expect, it } from "vitest";

import { contractKeys } from "@/test-utils/contract";

import {
  faqFormSchema,
  moveItem,
  shopInfoFormSchema,
  shopInfoResponseSchema,
  toShopInfoForm,
} from "../schema";

const BLANK = toShopInfoForm({ story: null, shipping_policy: null, return_policy: null, faq: [] });
const parse = (patch: object = {}) => shopInfoFormSchema.safeParse({ ...BLANK, ...patch });

describe("shop info response", () => {
  it("mirrors the contract", () => {
    expect(Object.keys(shopInfoResponseSchema.shape).sort()).toEqual(
      contractKeys("/v1/shop/info", "get")
    );
    expect(shopInfoResponseSchema.parse({ info: {}, locked: true })).toEqual({
      info: { story: null, shipping_policy: null, return_policy: null, faq: [] },
      locked: true,
    });
  });
});

describe("shopInfoFormSchema", () => {
  it("turns an empty form into an empty info", () => {
    const r = parse();
    expect(r.success && r.data).toEqual({
      story: null,
      shipping_policy: null,
      return_policy: null,
      faq: [],
    });
  });

  it("limits the story to 3000 characters", () => {
    expect(parse({ story: "x".repeat(3000) }).success).toBe(true);
    expect(parse({ story: "x".repeat(3001) }).success).toBe(false);
  });

  it("takes processing days 0 to 14 and needs them for a note", () => {
    const ok = parse({ processing_days: "0", shipping_note: " Senin–Jumat " });
    expect(ok.success && ok.data.shipping_policy).toEqual({
      processing_days: 0,
      note: "Senin–Jumat",
    });
    expect(parse({ processing_days: "15" }).success).toBe(false);
    expect(parse({ processing_days: "1.5" }).success).toBe(false);
    expect(parse({ shipping_note: "catatan" }).success).toBe(false);
  });

  it("needs days when returns are accepted, 1 to 30, and sends the payer", () => {
    expect(parse({ return_accepted: true }).success).toBe(false);
    expect(parse({ return_accepted: true, return_days: "31" }).success).toBe(false);
    expect(parse({ return_accepted: true, return_days: "0" }).success).toBe(false);
    const r = parse({
      return_accepted: true,
      return_days: "7",
      return_fee_paid_by: "seller",
      return_conditions: "Segel utuh",
    });
    expect(r.success && r.data.return_policy).toEqual({
      accepted: true,
      days: 7,
      fee_paid_by: "seller",
      conditions: "Segel utuh",
    });
  });

  it("states no returns only with conditions text, and drops days then", () => {
    const r = parse({ return_conditions: "Tidak menerima retur", return_days: "9" });
    expect(r.success && r.data.return_policy).toEqual({
      accepted: false,
      days: null,
      fee_paid_by: null,
      conditions: "Tidak menerima retur",
    });
  });

  it("allows 20 FAQ items and no more", () => {
    const item = { question: "q", answer: "a" };
    expect(parse({ faq: Array.from({ length: 20 }, () => item) }).success).toBe(true);
    expect(parse({ faq: Array.from({ length: 21 }, () => item) }).success).toBe(false);
  });
});

describe("faqFormSchema", () => {
  const schema = faqFormSchema(10);

  it("drops blank rows and trims the rest", () => {
    expect(
      schema.parse([
        { question: "", answer: "  " },
        { question: " Q ", answer: " A " },
      ])
    ).toEqual([{ question: "Q", answer: "A" }]);
  });

  it("flags the empty part of a half-filled row at its own index", () => {
    const r = schema.safeParse([
      { question: "", answer: "" },
      { question: "Q", answer: "" },
    ]);
    expect(r.success).toBe(false);
    expect(!r.success && r.error.issues.map((i) => [i.path.join("."), i.message])).toEqual([
      ["1.answer", "Tulis jawabannya"],
    ]);
  });

  it("keeps the 150 and 1000 character limits", () => {
    expect(
      schema.safeParse([{ question: "q".repeat(150), answer: "a".repeat(1000) }]).success
    ).toBe(true);
    expect(schema.safeParse([{ question: "q".repeat(151), answer: "a" }]).success).toBe(false);
    expect(schema.safeParse([{ question: "q", answer: "a".repeat(1001) }]).success).toBe(false);
  });
});

describe("moveItem", () => {
  it("moves within range and ignores out-of-range moves", () => {
    expect(moveItem([1, 2, 3], 0, 2)).toEqual([2, 3, 1]);
    expect(moveItem([1, 2, 3], 0, -1)).toEqual([1, 2, 3]);
    expect(moveItem([1, 2, 3], 2, 3)).toEqual([1, 2, 3]);
  });
});

describe("toShopInfoForm", () => {
  it("round-trips a full info", () => {
    const info = {
      story: "Cerita",
      shipping_policy: { processing_days: 2, note: "Cepat" },
      return_policy: { accepted: true, days: 7, fee_paid_by: "buyer" as const, conditions: null },
      faq: [{ question: "Q", answer: "A" }],
    };
    const r = shopInfoFormSchema.safeParse(toShopInfoForm(info));
    expect(r.success && r.data).toEqual(info);
  });
});

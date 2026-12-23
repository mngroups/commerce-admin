import {
  type FaqItem,
  PRODUCT_FAQ_MAX,
  RETURN_FEE_PAYERS,
  type ShopInfo,
  STORE_FAQ_MAX,
  shopInfoSchema,
} from "@mono/commerce";
import { z } from "zod";

export type { FaqItem, ShopInfo };
export { PRODUCT_FAQ_MAX, STORE_FAQ_MAX };

export const QUESTION_MAX = 150;
export const ANSWER_MAX = 1000;
export const STORY_MAX = 3000;
export const NOTE_MAX = 1000;
export const CONDITIONS_MAX = 1000;
export const PROCESSING_DAYS_MAX = 14;
export const RETURN_DAYS_MAX = 30;

/** `GET/PUT /v1/shop/info`: the seller's info, and whether the plan lacks `ai_visibility`. */
export const shopInfoResponseSchema = z.object({ info: shopInfoSchema, locked: z.boolean() });
export type ShopInfoResponse = z.infer<typeof shopInfoResponseSchema>;

/** One FAQ row as typed in a form. */
export type FaqRow = { question: string; answer: string };

/**
 * The FAQ list of a form: a row left fully blank is dropped, a half-filled one is an error on its
 * empty part (at the row's own index), and each part keeps the API's limit.
 */
export const faqFormSchema = (max: number) =>
  z
    .array(z.object({ question: z.string(), answer: z.string() }))
    .superRefine((rows, ctx) => {
      if (rows.length > max) {
        ctx.addIssue({ code: "custom", message: `Maksimal ${max} pertanyaan` });
      }
      rows.forEach((row, i) => {
        const question = row.question.trim();
        const answer = row.answer.trim();
        if (question === "" && answer === "") return;
        const issue = (field: "question" | "answer", message: string) =>
          ctx.addIssue({ code: "custom", message, path: [i, field] });
        if (question === "") issue("question", "Tulis pertanyaannya");
        else if (question.length > QUESTION_MAX)
          issue("question", `Pertanyaan maksimal ${QUESTION_MAX} karakter`);
        if (answer === "") issue("answer", "Tulis jawabannya");
        else if (answer.length > ANSWER_MAX)
          issue("answer", `Jawaban maksimal ${ANSWER_MAX} karakter`);
      });
    })
    .transform((rows) =>
      rows
        .map((r) => ({ question: r.question.trim(), answer: r.answer.trim() }))
        .filter((r) => r.question !== "" || r.answer !== "")
    );

const blankToNull = (v: string) => (v.trim() === "" ? null : v.trim());

const daysField = (min: number, max: number, message: string) =>
  z.string().refine((v) => {
    const t = v.trim();
    if (t === "") return true;
    const n = Number(t);
    return /^\d+$/.test(t) && n >= min && n <= max;
  }, message);

/** The store info form: typed text in, the `shopInfoSchema` body out. */
export const shopInfoFormSchema = z
  .object({
    story: z.string().max(STORY_MAX, `Cerita maksimal ${STORY_MAX} karakter`),
    processing_days: daysField(0, PROCESSING_DAYS_MAX, "Lama proses 0–14 hari"),
    shipping_note: z.string().max(NOTE_MAX, `Catatan maksimal ${NOTE_MAX} karakter`),
    return_accepted: z.boolean(),
    return_days: daysField(1, RETURN_DAYS_MAX, "Lama retur 1–30 hari"),
    return_fee_paid_by: z.enum(RETURN_FEE_PAYERS),
    return_conditions: z.string().max(CONDITIONS_MAX, `Syarat maksimal ${CONDITIONS_MAX} karakter`),
    faq: faqFormSchema(STORE_FAQ_MAX),
  })
  .superRefine((v, ctx) => {
    if (v.processing_days.trim() === "" && v.shipping_note.trim() !== "") {
      ctx.addIssue({
        code: "custom",
        message: "Isi lama proses pengiriman",
        path: ["processing_days"],
      });
    }
    if (v.return_accepted && v.return_days.trim() === "") {
      ctx.addIssue({ code: "custom", message: "Isi lama retur", path: ["return_days"] });
    }
  })
  .transform(
    (v): ShopInfo => ({
      story: blankToNull(v.story),
      shipping_policy:
        v.processing_days.trim() === ""
          ? null
          : { processing_days: Number(v.processing_days), note: blankToNull(v.shipping_note) },
      return_policy: v.return_accepted
        ? {
            accepted: true,
            days: Number(v.return_days),
            fee_paid_by: v.return_fee_paid_by,
            conditions: blankToNull(v.return_conditions),
          }
        : blankToNull(v.return_conditions)
          ? {
              accepted: false,
              days: null,
              fee_paid_by: null,
              conditions: blankToNull(v.return_conditions),
            }
          : null,
      faq: v.faq,
    })
  );

export type ShopInfoFormInput = z.input<typeof shopInfoFormSchema>;

/** A saved `ShopInfo` as form text. */
export function toShopInfoForm(info: ShopInfo): ShopInfoFormInput {
  const ret = info.return_policy;
  return {
    story: info.story ?? "",
    processing_days: info.shipping_policy ? String(info.shipping_policy.processing_days) : "",
    shipping_note: info.shipping_policy?.note ?? "",
    return_accepted: ret?.accepted ?? false,
    return_days: ret?.days ? String(ret.days) : "",
    return_fee_paid_by: ret?.fee_paid_by ?? "buyer",
    return_conditions: ret?.conditions ?? "",
    faq: info.faq.map((f) => ({ question: f.question, answer: f.answer })),
  };
}

/** Moves item `from` to `to`; the list itself when either is out of range. */
export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (from < 0 || to < 0 || from >= items.length || to >= items.length) return items;
  const next = items.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

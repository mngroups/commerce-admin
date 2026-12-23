import { FREEZE_REASONS, REFUND_STATUSES } from "@mono/commerce";
import { z } from "zod";

const count = z.number().int();

/** GET and POST /v1/platform/shops/{id}/protection: one shop's buyer protection, for the operator. */
export const protectionSchema = z.object({
  /** Masa awal: the shop has not graduated yet. */
  in_trial: z.boolean(),
  trial_graduated_at: z.string().nullable(),
  /** Orders that reached the buyer. */
  delivered_count: count,
  missed_deadlines_30d: count,
  refunds: z.object({
    requested: count,
    succeeded: count,
    failed: count,
    manual: count,
  }),
  /** Set while the shop's Biteship order quota is exhausted. */
  quota_problem: z.object({ since: z.string() }).nullable(),
  frozen: z.object({ at: z.string(), reason: z.enum(FREEZE_REASONS) }).nullable(),
  /** The refund consent: whether a consent stands (of any version), and every acceptance and withdrawal. */
  consent: z.object({
    current: z.boolean(),
    latest_version: z.string(),
    history: z.array(
      z.object({
        version: z.string(),
        accepted_at: z.string(),
        accepted_by_name: z.string(),
        withdrawn_at: z.string().nullable(),
        withdrawn_by_name: z.string().nullable(),
      })
    ),
  }),
  events: z.array(
    z.object({
      action: z.string(),
      reason: z.string().nullable(),
      note: z.string(),
      actor: z.string(),
      created_at: z.string(),
    })
  ),
});
export type Protection = z.infer<typeof protectionSchema>;

/** What an operator may do; each needs a note. */
export const PROTECTION_ACTIONS = ["graduate", "trial", "freeze", "unfreeze"] as const;
export type ProtectionAction = (typeof PROTECTION_ACTIONS)[number];
export type ProtectionBody = { action: ProtectionAction; note: string };

export const NOTE_MAX = 500;

/** GET /v1/platform/shops/{id}/refunds item. */
export const shopRefundSchema = z.object({
  id: z.string(),
  order_number: z.string(),
  amount: count,
  status: z.enum(REFUND_STATUSES),
  provider: z.string(),
  failure: z.string().nullable(),
  created_at: z.string(),
  settled_at: z.string().nullable(),
  settle_note: z.string().nullable(),
});
export type ShopRefund = z.infer<typeof shopRefundSchema>;
export const shopRefundListSchema = z.object({
  items: z.array(shopRefundSchema),
  total: count,
});
export type ShopRefundList = z.infer<typeof shopRefundListSchema>;
export type ShopRefundParams = { page: number; page_size: number };

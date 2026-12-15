import { ORDER_STATUSES } from "@mono/commerce";
import { z } from "zod";

/** GET /v1/customers, one item. */
export const customerSchema = z.object({
  buyer_id: z.string(),
  name: z.string().nullable(),
  /** Null for a buyer who signed in with a WhatsApp number only. */
  email: z.string().nullable(),
  phone: z.string().nullable(),
  order_count: z.number(),
  total_spent: z.number(),
  last_order_at: z.string(),
  marketing_consent: z.boolean(),
});
export const customerListSchema = z.object({ items: z.array(customerSchema), total: z.number() });

/** GET /v1/customers/{buyerId}; also what saving the note answers with. */
export const customerDetailSchema = customerSchema.extend({
  first_order_at: z.string(),
  note: z.string(),
  orders: z.array(
    z.object({
      id: z.string(),
      number: z.string(),
      status: z.enum(ORDER_STATUSES),
      total: z.number(),
      created_at: z.string(),
    })
  ),
});

export type Customer = z.infer<typeof customerSchema>;

/** What to call a customer: a phone-only buyer may have neither a name nor an email. */
export const customerLabel = (c: Pick<Customer, "name" | "email" | "phone">) =>
  c.name ?? c.email ?? c.phone ?? "Tanpa nama";

export type CustomerList = z.infer<typeof customerListSchema>;
export type CustomerDetail = z.infer<typeof customerDetailSchema>;
export type CustomerListParams = { search?: string; page: number; page_size: number };

export const NOTE_MAX = 2000;

import { z } from "zod";

/** One owner of a shop; `shop_count` is every shop this person holds. */
export const ownerSchema = z.object({
  user_id: z.string(),
  name: z.string(),
  email: z.string(),
  active: z.boolean(),
  shop_count: z.number(),
});
export const ownerListSchema = z.object({ items: z.array(ownerSchema) });
/** POST answers the owner, plus a one-time password when the account is new. */
export const addedOwnerSchema = z.object({
  owner: ownerSchema,
  temporary_password: z.string().optional(),
});
export const removedOwnerSchema = z.object({ user_id: z.string() });

export type Owner = z.infer<typeof ownerSchema>;

export const addOwnerFormSchema = z.object({
  email: z.string().trim().max(254).pipe(z.email("Email tidak valid")),
  name: z.string().trim().min(1, "Nama wajib diisi").max(100, "Maksimal 100 karakter"),
});
export type AddOwnerBody = z.infer<typeof addOwnerFormSchema>;

import { z } from "zod";

/** GET /v1/shop/staff item; also what a change of roles or access answers with. */
export const staffMemberSchema = z.object({
  user_id: z.string(),
  name: z.string(),
  email: z.string(),
  roles: z.array(z.object({ id: z.string(), name: z.string() })),
  active: z.boolean(),
  /** False for an account this shop did not create, or one used elsewhere too. */
  can_reset_password: z.boolean(),
  is_self: z.boolean(),
  /** `org_wide` reaches every shop of the org; `shop` only the shops in `shop_ids`. */
  access: z.enum(["org_wide", "shop"]),
  shop_ids: z.array(z.string()),
});
/** `unassigned`: org members with no shop yet; only an org-wide caller gets any. */
export const staffListSchema = z.object({
  items: z.array(staffMemberSchema),
  unassigned: z.array(staffMemberSchema),
});
export type StaffList = z.infer<typeof staffListSchema>;
export type StaffMember = z.infer<typeof staffMemberSchema>;

export const staffRoleSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  permissions: z.array(z.string()),
});
export const staffRoleListSchema = z.object({
  items: z.array(staffRoleSchema),
});
export type StaffRole = z.infer<typeof staffRoleSchema>;

/** `temporary_password` is there only when the account is new. */
export const addedStaffSchema = z.object({
  member: staffMemberSchema,
  created: z.boolean(),
  temporary_password: z.string().optional(),
});
export const staffPasswordSchema = z.object({ temporary_password: z.string() });
/** `removed_from_org`: the member had no shop left and left the organization too. */
export const removedStaffSchema = z.object({
  user_id: z.string(),
  removed_from_org: z.boolean(),
});

export const addStaffFormSchema = z.object({
  email: z.string().trim().max(254, "Maksimal 254 karakter").pipe(z.email("Email tidak valid")),
  name: z.string().trim().min(1, "Wajib diisi").max(100, "Maksimal 100 karakter"),
  role_ids: z.array(z.string()).min(1, "Pilih minimal satu peran"),
  /** Every shop of the org instead of this one; only an org-wide manager may ask. */
  org_wide: z.boolean().optional(),
});
export type AddStaffValues = z.infer<typeof addStaffFormSchema>;

/** Who was added and, for a new account, the password to hand over. */
export type AddedStaff = { name: string; password: string | null };

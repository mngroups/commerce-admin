import type { StaffMember, StaffRole } from "@/features/staff/schema";

export const ROLES: StaffRole[] = [
  { id: "r-owner", name: "Pemilik toko", description: "Semua akses toko" },
  { id: "r-staff", name: "Staf pesanan", description: null },
];
const asRole = ({ id, name }: StaffRole) => ({ id, name });

export const ME: StaffMember = {
  user_id: "u-me",
  name: "Ani",
  email: "ani@toko.id",
  roles: [asRole(ROLES[0])],
  active: true,
  can_reset_password: false,
  is_self: true,
};
export const BUDI: StaffMember = {
  user_id: "u-budi",
  name: "Budi",
  email: "budi@toko.id",
  roles: [asRole(ROLES[1])],
  active: true,
  can_reset_password: true,
  is_self: false,
};
export const CITRA: StaffMember = {
  ...BUDI,
  user_id: "u-citra",
  name: "Citra",
  email: "citra@toko.id",
  active: false,
  can_reset_password: false,
};

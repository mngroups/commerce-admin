import type { StaffMember, StaffRole } from "@/features/staff/schema";

export const ROLES: StaffRole[] = [
  {
    id: "r-owner",
    name: "Pemilik toko",
    description: "Semua akses toko",
    permissions: ["shop:all"],
  },
  {
    id: "r-staff",
    name: "Staf pesanan",
    description: null,
    permissions: ["shop.order:view"],
  },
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
  access: "org_wide",
  shop_ids: [],
};
export const BUDI: StaffMember = {
  user_id: "u-budi",
  name: "Budi",
  email: "budi@toko.id",
  roles: [asRole(ROLES[1])],
  active: true,
  can_reset_password: true,
  is_self: false,
  access: "shop",
  shop_ids: ["s1"],
};
/** A partner member who reaches every shop of the org. */
export const DEWI: StaffMember = {
  ...BUDI,
  user_id: "u-dewi",
  name: "Dewi",
  email: "dewi@partner.id",
  access: "org_wide",
  shop_ids: [],
};
/** An org member with no shop yet. */
export const EKA: StaffMember = {
  ...BUDI,
  user_id: "u-eka",
  name: "Eka",
  email: "eka@toko.id",
  roles: [],
  shop_ids: [],
};
export const CITRA: StaffMember = {
  ...BUDI,
  user_id: "u-citra",
  name: "Citra",
  email: "citra@toko.id",
  active: false,
  can_reset_password: false,
};

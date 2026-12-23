import { describe, expect, it } from "vitest";

import { contractKeys } from "@/test-utils/contract";

import {
  addedStaffSchema,
  addStaffFormSchema,
  removedStaffSchema,
  staffListSchema,
  staffMemberSchema,
  staffPasswordSchema,
  staffRoleSchema,
} from "../schema";

const keys = (schema: { shape: object }) => Object.keys(schema.shape).sort();

describe("staff schemas mirror the API", () => {
  it("members, roles, the added member and passwords", () => {
    expect(keys(staffMemberSchema)).toEqual(contractKeys("/v1/shop/staff", "get", "items"));
    expect(keys(staffListSchema)).toEqual(["items", "unassigned"]);
    expect(keys(removedStaffSchema)).toEqual(
      contractKeys("/v1/shop/staff/{userId}/access", "delete")
    );
    expect(keys(staffRoleSchema)).toEqual(contractKeys("/v1/shop/staff/roles", "get", "items"));
    expect(keys(addedStaffSchema)).toEqual(contractKeys("/v1/shop/staff", "post"));
    expect(keys(staffPasswordSchema)).toEqual(
      contractKeys("/v1/shop/staff/{userId}/reset-password", "post")
    );
  });
});

describe("addStaffFormSchema", () => {
  it("trims, and wants an email, a name and at least one role", () => {
    expect(
      addStaffFormSchema.parse({
        email: " budi@toko.id ",
        name: " Budi ",
        role_ids: ["r1"],
      })
    ).toEqual({ email: "budi@toko.id", name: "Budi", role_ids: ["r1"] });
    const bad = addStaffFormSchema.safeParse({
      email: "budi",
      name: " ",
      role_ids: [],
    });
    expect(bad.error?.issues.map((i) => i.message)).toEqual([
      "Email tidak valid",
      "Wajib diisi",
      "Pilih minimal satu peran",
    ]);
  });
});

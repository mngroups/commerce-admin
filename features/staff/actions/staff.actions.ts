"use server";

import { wrapServerAction } from "@mono/auth";

import { apiData } from "@/lib/api";

import {
  type AddStaffValues,
  addedStaffSchema,
  removedStaffSchema,
  type StaffMember,
  type StaffRole,
  staffListSchema,
  staffMemberSchema,
  staffPasswordSchema,
  staffRoleListSchema,
} from "../schema";

const STAFF = "/v1/shop/staff";
const member = (userId: string) => `${STAFF}/${encodeURIComponent(userId)}`;

export async function listStaffAction(): Promise<StaffMember[]> {
  return (await apiData(STAFF, { method: "GET" }, staffListSchema)).items;
}

export async function listStaffRolesAction(): Promise<StaffRole[]> {
  return (await apiData(`${STAFF}/roles`, { method: "GET" }, staffRoleListSchema)).items;
}

export async function addStaffAction(body: AddStaffValues) {
  return wrapServerAction(() =>
    apiData(STAFF, { method: "POST", body: JSON.stringify(body) }, addedStaffSchema)
  );
}

export async function setStaffRolesAction(userId: string, roleIds: string[]) {
  return wrapServerAction(() =>
    apiData(
      `${member(userId)}/roles`,
      { method: "PUT", body: JSON.stringify({ role_ids: roleIds }) },
      staffMemberSchema
    )
  );
}

export async function setStaffActiveAction(userId: string, active: boolean) {
  const path = active ? "activate" : "deactivate";
  return wrapServerAction(() =>
    apiData(`${member(userId)}/${path}`, { method: "POST" }, staffMemberSchema)
  );
}

export async function removeStaffAction(userId: string) {
  return wrapServerAction(() =>
    apiData(`${member(userId)}/remove`, { method: "POST" }, removedStaffSchema)
  );
}

export async function resetStaffPasswordAction(userId: string) {
  return wrapServerAction(() =>
    apiData(`${member(userId)}/reset-password`, { method: "POST" }, staffPasswordSchema)
  );
}

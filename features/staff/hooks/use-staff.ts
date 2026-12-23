"use client";

import { unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { STAFF_USAGE_KEY } from "@/features/plan/hooks/use-shop-plan";
import { shopKey, useShopId } from "@/features/shop/shop-context";
import { toast } from "@/lib/toast";

import {
  addStaffAction,
  grantStaffAccessAction,
  listStaffAction,
  listStaffRolesAction,
  removeStaffAction,
  resetStaffPasswordAction,
  revokeStaffAccessAction,
  setStaffActiveAction,
  setStaffOrgWideAction,
  setStaffRolesAction,
} from "../actions/staff.actions";
import type { AddedStaff, AddStaffValues } from "../schema";

export const STAFF_KEY = "staff";
export const STAFF_ROLES_KEY = "staff-roles";

export function useStaff() {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, STAFF_KEY),
    queryFn: () => listStaffAction(),
    staleTime: 0,
  });
}

/** The roles a seller may give; fetched only while a form needs them. */
export function useStaffRoles(enabled: boolean) {
  const shopId = useShopId();
  return useQuery({
    queryKey: shopKey(shopId, STAFF_ROLES_KEY),
    queryFn: () => listStaffRolesAction(),
    enabled,
  });
}

/** Refreshes the list and the plan's staff figure, after a refusal too: they may be old. */
function useStaffMutation<V>(run: (vars: V) => Promise<void>) {
  const shopId = useShopId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: run,
    gcTime: 0,
    onError: (error) => toast.error(getErrorMessage(error)),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: shopKey(shopId, STAFF_KEY) });
      void qc.invalidateQueries({ queryKey: shopKey(shopId, STAFF_USAGE_KEY) });
    },
  });
}

/**
 * The temporary password goes to the caller's component state from inside the mutation and is
 * never returned, so no query or mutation cache holds it.
 */
export const useAddStaff = (onAdded: (added: AddedStaff) => void) =>
  useStaffMutation(async (values: AddStaffValues) => {
    const added = unwrapServerAction(await addStaffAction(values));
    onAdded({
      name: added.member.name,
      password: added.temporary_password ?? null,
    });
  });

/** See `useAddStaff` for how the password is handed over. */
export const useResetStaffPassword = (onReset: (userId: string, password: string) => void) =>
  useStaffMutation(async (userId: string) => {
    const answer = unwrapServerAction(await resetStaffPasswordAction(userId));
    onReset(userId, answer.temporary_password);
  });

export const useSetStaffRoles = () =>
  useStaffMutation(async ({ userId, roleIds }: { userId: string; roleIds: string[] }) => {
    unwrapServerAction(await setStaffRolesAction(userId, roleIds));
  });

export const useSetStaffActive = () =>
  useStaffMutation(async ({ userId, active }: { userId: string; active: boolean }) => {
    unwrapServerAction(await setStaffActiveAction(userId, active));
  });

export const useRemoveStaff = () =>
  useStaffMutation(async (userId: string) => {
    unwrapServerAction(await removeStaffAction(userId));
  });

export const useGrantStaffAccess = () =>
  useStaffMutation(async (userId: string) => {
    unwrapServerAction(await grantStaffAccessAction(userId));
  });

export const useRevokeStaffAccess = () =>
  useStaffMutation(async (userId: string) => {
    unwrapServerAction(await revokeStaffAccessAction(userId));
  });

export const useSetStaffOrgWide = () =>
  useStaffMutation(async ({ userId, orgWide }: { userId: string; orgWide: boolean }) => {
    unwrapServerAction(await setStaffOrgWideAction(userId, orgWide));
  });

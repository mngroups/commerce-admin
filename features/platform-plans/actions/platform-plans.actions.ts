"use server";

import { ApiError, wrapServerAction } from "@mono/auth";

import { apiData } from "@/lib/api";

import {
  type PlanChange,
  type PlanPatchBody,
  type PlanView,
  planChangeListSchema,
  planViewSchema,
} from "../schema";

const planPath = (code: string) => `/v1/platform/plans/${encodeURIComponent(code)}`;

/** One plan; null when the code is unknown (404). The list is `listPlansAction` (platform-shops). */
export async function getPlanAction(code: string): Promise<PlanView | null> {
  try {
    return await apiData(planPath(code), { method: "GET" }, planViewSchema);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function listPlanChangesAction(code: string): Promise<PlanChange[]> {
  return (await apiData(`${planPath(code)}/changes`, { method: "GET" }, planChangeListSchema))
    .items;
}

export async function updatePlanAction(code: string, body: PlanPatchBody) {
  return wrapServerAction(() =>
    apiData(planPath(code), { method: "PATCH", body: JSON.stringify(body) }, planViewSchema)
  );
}

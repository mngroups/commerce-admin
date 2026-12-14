"use server";

import { apiData } from "@/lib/api";

import { type PlatformCategory, platformCategoryListSchema } from "../platform-category-schema";

export async function listPlatformCategoriesAction(): Promise<PlatformCategory[]> {
  return apiData("/v1/platform-categories", { method: "GET" }, platformCategoryListSchema);
}

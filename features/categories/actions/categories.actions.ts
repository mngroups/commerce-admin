"use server";

import { wrapServerAction } from "@mono/auth";
import { z } from "zod";

import { apiData } from "@/lib/api";

import { type Category, type CategoryBody, categoryListSchema, categorySchema } from "../schema";

const CATEGORIES = "/v1/catalog/categories";
const categoryPath = (id: string) => `${CATEGORIES}/${encodeURIComponent(id)}`;

export async function listCategoriesAction(): Promise<Category[]> {
  return (await apiData(CATEGORIES, { method: "GET" }, categoryListSchema)).items;
}

export async function createCategoryAction(body: CategoryBody) {
  return wrapServerAction(() =>
    apiData(CATEGORIES, { method: "POST", body: JSON.stringify(body) }, categorySchema)
  );
}

export async function updateCategoryAction(id: string, body: CategoryBody) {
  return wrapServerAction(() =>
    apiData(categoryPath(id), { method: "PATCH", body: JSON.stringify(body) }, categorySchema)
  );
}

export async function deleteCategoryAction(id: string) {
  return wrapServerAction(() => apiData(categoryPath(id), { method: "DELETE" }, z.null()));
}

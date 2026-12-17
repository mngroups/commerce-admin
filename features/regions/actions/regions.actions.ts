"use server";

import { wrapServerAction } from "@mono/auth";

import { apiData } from "@/lib/api";

import { regionListSchema } from "../schema";

/** Kelurahan matching a name or a postal code. Wrapped so the API's message survives Next's redaction. */
export async function searchRegionsAction(q: string) {
  return wrapServerAction(
    async () =>
      (await apiData(`/v1/regions?q=${encodeURIComponent(q)}`, { method: "GET" }, regionListSchema))
        .items
  );
}

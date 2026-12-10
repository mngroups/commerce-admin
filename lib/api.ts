import "server-only";

import { ApiError, apiEnvelope } from "@mono/auth";
import type { z } from "zod";

import { apiClient } from "@/lib/session";

type RequestOptions = Parameters<typeof apiClient>[1];

/**
 * Calls the API and returns the envelope's `data`, validated by `dataSchema`. A non-success
 * envelope throws `ApiError` with the API's Indonesian message and status. Server Actions call
 * it directly for reads and inside `wrapServerAction` for mutations, so the message survives
 * Next's production redaction and reaches the toast as-is.
 */
export async function apiData<T extends z.ZodTypeAny>(
  path: string,
  options: RequestOptions,
  dataSchema: T
): Promise<z.infer<T>> {
  const res = await apiClient(path, options, apiEnvelope(dataSchema));
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  // The envelope's generic `data: T` doesn't survive zod's object output type for an open T.
  return (res as { data: z.infer<T> }).data;
}

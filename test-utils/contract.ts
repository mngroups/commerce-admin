import { z } from "zod";

import openapi from "@/contract/openapi.json";

type Schema = {
  $ref?: string;
  type?: string;
  nullable?: boolean;
  properties?: Record<string, Schema>;
  items?: Schema;
  anyOf?: Schema[];
};

const doc = openapi as unknown as {
  paths: Record<
    string,
    Record<string, { responses: Record<string, { content?: Record<string, { schema: Schema }> }> }>
  >;
};

function resolve(schema: Schema): Schema {
  if (!schema.$ref) return schema;
  const target = schema.$ref
    .replace(/^#\//, "")
    .split("/")
    .reduce<unknown>((node, key) => (node as Record<string, unknown>)[key], doc);
  return resolve(target as Schema);
}

type At = "items" | "array";

/** The properties of `data` (or of `data.items[]`, or of `data[]` when `data` is an array). */
function contractProperties(
  path: string,
  method: string,
  at?: At,
  nested: string[] = []
): Record<string, Schema> {
  const op = doc.paths[path]?.[method];
  const response = op?.responses["200"] ?? op?.responses["201"];
  const body = response?.content?.["application/json"]?.schema;
  if (!body) throw new Error(`No JSON response for ${method.toUpperCase()} ${path}`);
  let data = resolve(resolve(body).properties?.data as Schema);
  if (at === "items") data = resolve(resolve(data.properties?.items as Schema).items as Schema);
  if (at === "array") data = resolve(data.items as Schema);
  // A property name steps into that object; "[]" steps into the items of an array.
  for (const step of nested) {
    data = resolve(step === "[]" ? (data.items as Schema) : (data.properties?.[step] as Schema));
  }
  return data.properties ?? {};
}

/**
 * Sorted response keys of one operation, read from `contract/openapi.json` (a copy of
 * commerce-api's). Feature tests compare their Zod response schemas with it, so a renamed or
 * missing field fails a test instead of a page.
 */
export function contractKeys(path: string, method: string, at?: At): string[] {
  return Object.keys(contractProperties(path, method, at)).sort();
}

/** Keys of a nested object of the response, e.g. `["campaigns", "[]", "ads", "[]"]`. */
export function contractNestedKeys(path: string, method: string, nested: string[]): string[] {
  return Object.keys(contractProperties(path, method, undefined, nested)).sort();
}

/** Sorted response keys the API may answer with `null`; compare with `nullableKeys`. */
export function contractNullableKeys(path: string, method: string, at?: At): string[] {
  return Object.entries(contractProperties(path, method, at))
    .filter(([, schema]) => resolve(schema).nullable)
    .map(([key]) => key)
    .sort();
}

/** Sorted keys of a Zod object that accept `null`. */
export function nullableKeys(schema: z.ZodObject): string[] {
  return Object.entries(schema.shape)
    .filter(([, field]) => z.safeParse(field, null).success)
    .map(([key]) => key)
    .sort();
}

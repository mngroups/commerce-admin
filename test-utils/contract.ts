import openapi from "@/contract/openapi.json";

type Schema = {
  $ref?: string;
  type?: string;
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

/**
 * Sorted keys of `data` (or of `data.items[]`, or of `data[]` when `data` is an array) in the API's response for one operation, read
 * from `contract/openapi.json` (a copy of commerce-api's). Feature tests compare their Zod
 * response schemas with it, so a renamed or missing field fails a test instead of a page.
 */
export function contractKeys(path: string, method: string, at?: "items" | "array"): string[] {
  const op = doc.paths[path]?.[method];
  const response = op?.responses["200"] ?? op?.responses["201"];
  const body = response?.content?.["application/json"]?.schema;
  if (!body) throw new Error(`No JSON response for ${method.toUpperCase()} ${path}`);
  let data = resolve(resolve(body).properties?.data as Schema);
  if (at === "items") data = resolve(resolve(data.properties?.items as Schema).items as Schema);
  if (at === "array") data = resolve(data.items as Schema);
  return Object.keys(data.properties ?? {}).sort();
}

import { StatusLabel } from "@mono/ui";

/** Marks an order paid in cash on delivery; nothing for any other payment. */
export function CodBadge({ method }: { method: string }) {
  if (method !== "cod") return null;
  return <StatusLabel tone="warning">COD</StatusLabel>;
}

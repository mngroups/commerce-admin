/** "Ukuran: M · Warna: Hitam", or "Standar" for a product without options. */
export function variantLabel(variant: { options: Record<string, string> }): string {
  const parts = Object.entries(variant.options).map(([name, value]) => `${name}: ${value}`);
  return parts.length > 0 ? parts.join(" · ") : "Standar";
}

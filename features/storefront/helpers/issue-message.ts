import type { z } from "zod";

/**
 * An Indonesian line for a storefront-config Zod issue. Zod's own messages are English; the
 * schema's custom refines (hero image, unique ids) already speak Indonesian and pass through.
 */
export function issueMessage(issue: z.core.$ZodIssue): string {
  const path = issue.path.map(String);
  const has = (key: string) => path.includes(key);
  if (issue.code === "custom") return issue.message;
  if (has("whatsapp")) return "Nomor WhatsApp tidak valid";
  if (has("brand_color")) return "Format warna #RRGGBB";
  if (has("announcement") && has("text")) return "Teks pengumuman wajib diisi";
  if (issue.code === "too_small") {
    if (path.at(-1) === "product_ids") return "Pilih minimal satu produk";
    if (path.at(-1) === "category_ids") return "Pilih minimal satu kategori";
    if (path.at(-1) === "items") return "Tambahkan minimal satu item";
    if (path.at(-1) === "limit") return "Jumlah produk antara 4 dan 12";
    if (has("image_key")) return "Pilih gambar";
    return "Lengkapi isian yang wajib";
  }
  if (issue.code === "too_big") {
    if (path.at(-1) === "limit") return "Jumlah produk antara 4 dan 12";
    return issue.origin === "array" ? "Terlalu banyak item" : "Isian terlalu panjang";
  }
  if (has("image_key")) return "Pilih gambar";
  return "Isian belum lengkap";
}

import { z } from "zod";

/** One kelurahan with its kecamatan, city and postal code (`GET /v1/regions`). */
export const regionSchema = z.object({
  code: z.string(),
  village: z.string(),
  district: z.string(),
  district_code: z.string(),
  city: z.string(),
  province: z.string(),
  postal_code: z.string(),
});
export type Region = z.infer<typeof regionSchema>;

/** At most 20 items; under 2 characters the API answers none. */
export const regionListSchema = z.object({ items: z.array(regionSchema) });

export const MIN_QUERY = 2;
export const MAX_QUERY = 100;

/** "Sesetan, Denpasar Selatan, Kota Denpasar, Bali 80223" */
export const regionSummary = (r: Region) =>
  `${r.village}, ${r.district}, ${r.city}, ${r.province} ${r.postal_code}`;

/**
 * What an address saved without a village shows: its own kecamatan, kota, provinsi and
 * postal code, whichever it has; null when it has none.
 */
export function savedSummary(a: {
  district?: string;
  city?: string;
  province?: string;
  postal_code?: string;
}): string | null {
  const place = [a.district, a.city, a.province].filter(Boolean).join(", ");
  const text = [place, a.postal_code].filter(Boolean).join(" ");
  return text || null;
}

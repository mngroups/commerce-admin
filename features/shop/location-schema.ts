import { z } from "zod";

export const shopAddressSchema = z.object({
  line1: z.string(),
  district: z.string(),
  city: z.string(),
  province: z.string(),
  postal_code: z.string(),
  note: z.string(),
});
export type ShopAddress = z.infer<typeof shopAddressSchema>;

/** GET /v1/shop/location and GET /v1/platform/shops/{id}/location; every field may be unset. */
export const shopLocationSchema = z.object({
  address: shopAddressSchema.nullable(),
  lat: z.number().nullable(),
  lng: z.number().nullable(),
  region_code: z.string().nullable(),
  service_radius_m: z.number().nullable(),
});
export type ShopLocation = z.infer<typeof shopLocationSchema>;

/** "Jl. X 1, Kecamatan, Kota, Provinsi 80113 (catatan)". */
export function formatAddress(a: ShopAddress): string {
  const text = `${a.line1}, ${a.district}, ${a.city}, ${a.province} ${a.postal_code}`;
  return a.note ? `${text} (${a.note})` : text;
}

/** 5000 → "5 km", 2500 → "2,5 km", 800 → "800 m". */
export function formatRadius(m: number): string {
  return m < 1000 ? `${m} m` : `${(m / 1000).toLocaleString("id-ID")} km`;
}

/** "-8.650000, 115.216000", as a map app takes it. */
export const formatCoords = (lat: number, lng: number) => `${lat.toFixed(6)}, ${lng.toFixed(6)}`;

export const isEmptyLocation = (l: ShopLocation) =>
  l.address === null && l.lat === null && l.region_code === null && l.service_radius_m === null;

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

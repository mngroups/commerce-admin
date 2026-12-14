import { z } from "zod";

import type { ShopLocation } from "@/features/shop/location-schema";

const ADDRESS = ["line1", "district", "city", "province", "postal_code"] as const;
const REGION = /^\d{2}(\.\d{2}){0,2}$/;

/** A typed decimal ("-8,65" or "-8.65"); NaN when it is not one. */
const decimal = (v: string) => {
  const text = v.trim().replace(",", ".");
  return /^-?\d+(\.\d+)?$/.test(text) ? Number(text) : Number.NaN;
};

const text = z.string();

/** The operator's location form: text in, the full-replace body (`ShopLocationInput`) out. */
export const locationFormSchema = z
  .object({
    line1: text,
    district: text,
    city: text,
    province: text,
    postal_code: text,
    note: text,
    lat: text,
    lng: text,
    region_code: text,
    radius_km: text,
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });
    const filled = (s: string) => s.trim() !== "";

    if ([...ADDRESS, "note" as const].some((k) => filled(v[k]))) {
      for (const k of ADDRESS) if (!filled(v[k])) issue(k, "Wajib diisi");
      if (filled(v.postal_code) && !/^\d{5}$/.test(v.postal_code.trim())) {
        issue("postal_code", "Kode pos 5 angka");
      }
    }

    if (filled(v.lat) !== filled(v.lng)) {
      issue(filled(v.lat) ? "lng" : "lat", "Isi lintang dan bujur bersama");
    } else if (filled(v.lat)) {
      const lat = decimal(v.lat);
      const lng = decimal(v.lng);
      if (!(lat >= -90 && lat <= 90)) issue("lat", "Lintang -90 sampai 90");
      if (!(lng >= -180 && lng <= 180)) issue("lng", "Bujur -180 sampai 180");
    }

    if (filled(v.region_code) && !REGION.test(v.region_code.trim())) {
      issue("region_code", "Format kode wilayah 31 / 31.71 / 31.71.01");
    }

    if (filled(v.radius_km)) {
      const m = Math.round(decimal(v.radius_km) * 1000);
      if (!(m >= 1 && m <= 100_000)) issue("radius_km", "Radius 0,001–100 km");
    }
  })
  .transform((v): ShopLocation => {
    const hasAddress = ADDRESS.some((k) => v[k].trim() !== "");
    return {
      address: hasAddress
        ? {
            line1: v.line1.trim(),
            district: v.district.trim(),
            city: v.city.trim(),
            province: v.province.trim(),
            postal_code: v.postal_code.trim(),
            note: v.note.trim(),
          }
        : null,
      lat: v.lat.trim() === "" ? null : decimal(v.lat),
      lng: v.lng.trim() === "" ? null : decimal(v.lng),
      region_code: v.region_code.trim() || null,
      service_radius_m: v.radius_km.trim() === "" ? null : Math.round(decimal(v.radius_km) * 1000),
    };
  });

export type LocationFormInput = z.input<typeof locationFormSchema>;

export const EMPTY_LOCATION_FORM: LocationFormInput = {
  line1: "",
  district: "",
  city: "",
  province: "",
  postal_code: "",
  note: "",
  lat: "",
  lng: "",
  region_code: "",
  radius_km: "",
};

/** A saved location as form text; the radius in km. */
export function toLocationForm(l: ShopLocation): LocationFormInput {
  return {
    ...EMPTY_LOCATION_FORM,
    ...(l.address ?? {}),
    lat: l.lat === null ? "" : String(l.lat),
    lng: l.lng === null ? "" : String(l.lng),
    region_code: l.region_code ?? "",
    radius_km: l.service_radius_m === null ? "" : String(l.service_radius_m / 1000),
  };
}

/** "-6.2, 106.816666" as a map app copies it → [lat, lng]; null for anything else. */
export function splitCoordinatePair(value: string): [string, string] | null {
  const m = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/.exec(value);
  return m ? [m[1], m[2]] : null;
}

import { describe, expect, it } from "vitest";

import { LOCATION } from "@/test-utils/fixtures/location";

import {
  EMPTY_LOCATION_FORM,
  type LocationFormInput,
  locationFormSchema,
  toLocationForm,
} from "../location-form-schema";

const FULL: LocationFormInput = {
  line1: "Jl. Teuku Umar 1",
  district: "Denpasar Barat",
  city: "Denpasar",
  province: "Bali",
  postal_code: "80113",
  note: "",
  lat: "-8.65",
  lng: "115.216",
  region_code: "51.71.01",
  radius_km: "5",
};

const errors = (input: LocationFormInput) => {
  const r = locationFormSchema.safeParse(input);
  return r.success
    ? {}
    : Object.fromEntries(r.error.issues.map((i) => [i.path.join("."), i.message]));
};

describe("locationFormSchema", () => {
  it("builds the full replace body", () => {
    expect(locationFormSchema.parse(FULL)).toEqual(LOCATION);
  });

  it("round-trips a saved location", () => {
    expect(locationFormSchema.parse(toLocationForm(LOCATION))).toEqual(LOCATION);
  });

  it("sends nulls for an empty form", () => {
    expect(locationFormSchema.parse(EMPTY_LOCATION_FORM)).toEqual({
      address: null,
      lat: null,
      lng: null,
      region_code: null,
      service_radius_m: null,
    });
  });

  it("needs every address field once one is filled", () => {
    expect(errors({ ...EMPTY_LOCATION_FORM, city: "Denpasar" })).toEqual({
      line1: "Wajib diisi",
      district: "Wajib diisi",
      province: "Wajib diisi",
      postal_code: "Wajib diisi",
    });
    expect(errors({ ...FULL, postal_code: "8011" })).toEqual({ postal_code: "Kode pos 5 angka" });
  });

  it("needs latitude and longitude together, in range", () => {
    expect(errors({ ...FULL, lng: "" })).toEqual({ lng: "Isi lintang dan bujur bersama" });
    expect(errors({ ...FULL, lat: "" })).toEqual({ lat: "Isi lintang dan bujur bersama" });
    expect(errors({ ...FULL, lat: "91" })).toEqual({ lat: "Lintang -90 sampai 90" });
    expect(errors({ ...FULL, lng: "abc" })).toEqual({ lng: "Bujur -180 sampai 180" });
    expect(locationFormSchema.parse({ ...FULL, lat: "-8,65" }).lat).toBe(-8.65);
  });

  it("checks the region code and reads the radius in km", () => {
    expect(errors({ ...FULL, region_code: "31.7" })).toEqual({
      region_code: "Format kode wilayah 31 / 31.71 / 31.71.01",
    });
    expect(locationFormSchema.parse({ ...FULL, radius_km: "2,5" }).service_radius_m).toBe(2500);
    expect(locationFormSchema.parse({ ...FULL, radius_km: "" }).service_radius_m).toBeNull();
    expect(errors({ ...FULL, radius_km: "101" })).toEqual({ radius_km: "Radius 0,001–100 km" });
    expect(errors({ ...FULL, radius_km: "0" })).toEqual({ radius_km: "Radius 0,001–100 km" });
  });
});

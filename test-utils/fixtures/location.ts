import type { ShopLocation } from "@/features/shop/location-schema";

export const LOCATION: ShopLocation = {
  address: {
    line1: "Jl. Teuku Umar 1",
    district: "Denpasar Barat",
    city: "Denpasar",
    province: "Bali",
    postal_code: "80113",
    note: "",
  },
  lat: -8.65,
  lng: 115.216,
  region_code: "51.71.01",
  service_radius_m: 5000,
};

export const EMPTY_LOCATION: ShopLocation = {
  address: null,
  lat: null,
  lng: null,
  region_code: null,
  service_radius_m: null,
};

/** Indonesia's zones a shop keeps its calendar in; none observes daylight saving. */
export const SHOP_TIMEZONES = ["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"] as const;
export type ShopTimezone = (typeof SHOP_TIMEZONES)[number];

/** A shop's zone until its settings load, and the API's default. */
export const DEFAULT_TIMEZONE: ShopTimezone = "Asia/Makassar";

/** Operator pages span many shops: they keep MN's own zone. */
export const PLATFORM_TIMEZONE: ShopTimezone = "Asia/Jakarta";

/** What Indonesians call each zone. */
export const TIMEZONE_LABELS: Record<ShopTimezone, string> = {
  "Asia/Jakarta": "WIB",
  "Asia/Makassar": "WITA",
  "Asia/Jayapura": "WIT",
};

/** The choice in shop settings: the label and where it applies. */
export const TIMEZONE_OPTIONS: { value: ShopTimezone; label: string }[] = [
  { value: "Asia/Jakarta", label: "WIB — Sumatra, Jawa, Kalimantan Barat & Tengah" },
  { value: "Asia/Makassar", label: "WITA — Bali, Nusa Tenggara, Sulawesi, Kalimantan lainnya" },
  { value: "Asia/Jayapura", label: "WIT — Maluku, Papua" },
];

const OFFSET_HOURS: Record<ShopTimezone, number> = {
  "Asia/Jakarta": 7,
  "Asia/Makassar": 8,
  "Asia/Jayapura": 9,
};

/** The zone's fixed offset from UTC, in milliseconds. */
export function offsetMs(tz: ShopTimezone): number {
  return OFFSET_HOURS[tz] * 60 * 60 * 1000;
}

import { offsetMs, type ShopTimezone } from "@/lib/timezone";

/** "Selamat pagi" and so on, by the shop's own clock. */
export function greetingAt(now: Date, timezone: ShopTimezone): string {
  const hour = new Date(now.getTime() + offsetMs(timezone)).getUTCHours();
  if (hour >= 4 && hour < 11) return "Selamat pagi";
  if (hour >= 11 && hour < 15) return "Selamat siang";
  if (hour >= 15 && hour < 18) return "Selamat sore";
  return "Selamat malam";
}

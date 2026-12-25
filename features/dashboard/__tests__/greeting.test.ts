import { describe, expect, it } from "vitest";

import { greetingAt } from "../greeting";

const at = (utc: string) => new Date(`2026-12-25T${utc}:00Z`);

describe("greetingAt", () => {
  it.each([
    ["20:59", "Selamat malam"], // 03:59 WIB
    ["21:00", "Selamat pagi"], // 04:00
    ["03:59", "Selamat pagi"], // 10:59
    ["04:00", "Selamat siang"], // 11:00
    ["08:00", "Selamat sore"], // 15:00
    ["11:00", "Selamat malam"], // 18:00
  ])("%s UTC in WIB: %s", (utc, expected) => {
    expect(greetingAt(at(utc), "Asia/Jakarta")).toBe(expected);
  });

  it("follows the shop's zone", () => {
    expect(greetingAt(at("03:30"), "Asia/Jakarta")).toBe("Selamat pagi");
    expect(greetingAt(at("03:30"), "Asia/Makassar")).toBe("Selamat siang");
  });
});

import { describe, expect, it } from "vitest";

import { BANKS, bankChoice, OTHER_BANK } from "../banks";

describe("banks", () => {
  it("lists the major banks first, in the agreed order", () => {
    expect(BANKS.slice(0, 8)).toEqual([
      "BCA",
      "BRI",
      "BNI",
      "Mandiri",
      "BSI (Bank Syariah Indonesia)",
      "CIMB Niaga",
      "Permata",
      "Danamon",
    ]);
    expect(BANKS).toHaveLength(58);
    expect(BANKS.at(-1)).toBe("Bank Papua");
  });

  it("has unique names the API accepts (40 characters at most)", () => {
    expect(new Set(BANKS).size).toBe(BANKS.length);
    expect(BANKS.every((b) => b.length <= 40)).toBe(true);
    expect(BANKS).not.toContain(OTHER_BANK);
  });

  it("maps a saved name to its choice", () => {
    expect(bankChoice("Bank Jago")).toBe("Bank Jago");
    expect(bankChoice("Bank Lama Sekali")).toBe(OTHER_BANK);
    expect(bankChoice("")).toBe("");
  });
});

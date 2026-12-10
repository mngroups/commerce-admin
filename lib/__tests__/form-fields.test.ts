import { describe, expect, it } from "vitest";
import { z } from "zod";

import { intField } from "../form-fields";

describe("intField", () => {
  const schema = z.object({ n: intField({ min: 1, max: 10, message: "1–10" }) });

  it.each([
    ["5", 5],
    [" 10 ", 10],
    ["1", 1],
  ])("reads %j", (input, expected) => {
    expect(schema.parse({ n: input })).toEqual({ n: expected });
  });

  it.each(["", "0", "11", "2.5", "abc", "-1"])("rejects %j with the message", (input) => {
    const result = schema.safeParse({ n: input });
    expect(result.error?.issues[0]?.message).toBe("1–10");
  });

  it("allows negatives when the minimum does", () => {
    const signed = intField({ message: "Angka" });
    expect(signed.parse("-2")).toBe(-2);
    expect(signed.safeParse("x").success).toBe(false);
  });
});

import { describe, expect, it } from "vitest";

import { contractKeys } from "@/test-utils/contract";

import { platformCategoryListSchema, platformCategorySchema } from "../platform-category-schema";

describe("platform category schema mirrors the API", () => {
  it("one category", () => {
    expect(Object.keys(platformCategorySchema.shape).sort()).toEqual(
      contractKeys("/v1/platform-categories", "get", "array")
    );
    const rows = [
      { id: "c1", slug: "fashion", name: "Fashion", parent_id: null },
      { id: "c2", slug: "pakaian-wanita", name: "Pakaian wanita", parent_id: "c1" },
    ];
    expect(platformCategoryListSchema.parse(rows)).toEqual(rows);
  });
});

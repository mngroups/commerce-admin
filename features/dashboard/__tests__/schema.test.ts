import { describe, expect, it } from "vitest";

import { contractKeys } from "@/test-utils/contract";

import { dashboardSchema } from "../schema";

describe("dashboard schema", () => {
  it("mirrors GET /v1/dashboard", () => {
    expect(Object.keys(dashboardSchema.shape).sort()).toEqual(contractKeys("/v1/dashboard", "get"));
  });
});

import { describe, expect, it } from "vitest";

import { contractKeys, contractNullableKeys, nullableKeys } from "@/test-utils/contract";
import { CHECK, PLATFORM_THEME, THEME_DETAIL } from "@/test-utils/fixtures/platform-themes";

import {
  platformThemeDetailSchema,
  platformThemeListSchema,
  platformThemeSchema,
  savedThemeSchema,
  themeCheckSchema,
} from "../schema";

const THEMES = "/v1/platform/themes";
const keys = (s: { shape: object }) => Object.keys(s.shape).sort();

describe("platform theme schemas mirror the API", () => {
  it("list and detail", () => {
    expect(keys(platformThemeListSchema)).toEqual(contractKeys(THEMES, "get"));
    expect(keys(platformThemeSchema)).toEqual(contractKeys(THEMES, "get", "items"));
    expect(keys(platformThemeDetailSchema)).toEqual(contractKeys(`${THEMES}/{id}`, "get"));
    expect(nullableKeys(platformThemeSchema)).toEqual(contractNullableKeys(THEMES, "get", "items"));
    expect(platformThemeSchema.parse(PLATFORM_THEME)).toEqual(PLATFORM_THEME);
    expect(platformThemeDetailSchema.parse(THEME_DETAIL)).toEqual(THEME_DETAIL);
  });

  it("check and save", () => {
    expect(keys(themeCheckSchema)).toEqual(contractKeys(`${THEMES}/check`, "post"));
    expect(keys(savedThemeSchema)).toEqual(contractKeys(THEMES, "post"));
    expect(themeCheckSchema.parse(CHECK)).toEqual(CHECK);
  });
});

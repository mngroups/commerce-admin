import { describe, expect, it } from "vitest";
import { contractKeys } from "@/test-utils/contract";
import { ADS_REPORT } from "@/test-utils/fixtures/ads";
import { AD_URL_TEMPLATE } from "../constants";
import { adsReportSchema } from "../schema";

describe("ads schema", () => {
  it("parses the report", () => {
    expect(adsReportSchema.parse(ADS_REPORT)).toEqual(ADS_REPORT);
  });

  it("matches the commerce-api contract", () => {
    expect(Object.keys(adsReportSchema.shape).sort()).toEqual(
      contractKeys("/v1/analytics/ads", "get")
    );
  });

  it("keeps the exact Meta URL template", () => {
    expect(AD_URL_TEMPLATE).toBe(
      "utm_source=facebook&utm_medium=paid&utm_campaign={{campaign.name}}&utm_content={{ad.name}}&ad_id={{ad.id}}&campaign_id={{campaign.id}}"
    );
  });
});

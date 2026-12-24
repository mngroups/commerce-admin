import { describe, expect, it } from "vitest";
import { contractKeys, contractNestedKeys } from "@/test-utils/contract";
import { ADS_REPORT, ADS_REPORT_WITH_COST } from "@/test-utils/fixtures/ads";
import { AD_URL_TEMPLATE } from "../constants";
import { metaStatusSchema } from "../meta-schema";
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

  it("parses a report with cost", () => {
    expect(adsReportSchema.parse(ADS_REPORT_WITH_COST)).toEqual(ADS_REPORT_WITH_COST);
  });

  it("matches the contract on nested objects too", () => {
    const keys = (shape: Record<string, unknown>) => Object.keys(shape).sort();
    const campaign = adsReportSchema.shape.campaigns.element;
    const path = "/v1/analytics/ads";
    expect(keys(campaign.shape)).toEqual(contractNestedKeys(path, "get", ["campaigns", "[]"]));
    expect(keys(campaign.shape.ads.element.shape)).toEqual(
      contractNestedKeys(path, "get", ["campaigns", "[]", "ads", "[]"])
    );
    const cost = adsReportSchema.shape.cost.unwrap();
    expect(keys(cost.shape)).toEqual(contractNestedKeys(path, "get", ["cost"]));
  });

  it("matches the contract for the Meta connection", () => {
    expect(Object.keys(metaStatusSchema.shape).sort()).toEqual(contractKeys("/v1/ads/meta", "get"));
    expect(Object.keys(metaStatusSchema.shape.ad_account.unwrap().shape).sort()).toEqual(
      contractNestedKeys("/v1/ads/meta", "get", ["ad_account"])
    );
  });

  it("keeps the exact Meta URL template", () => {
    expect(AD_URL_TEMPLATE).toBe(
      "utm_source=facebook&utm_medium=paid&utm_campaign={{campaign.name}}&utm_content={{ad.name}}&ad_id={{ad.id}}&campaign_id={{campaign.id}}"
    );
  });
});

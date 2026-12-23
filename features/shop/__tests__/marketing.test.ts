import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { contractKeys } from "@/test-utils/contract";
import { MARKETING, MARKETING_TUMBUH } from "@/test-utils/fixtures/shop";
import { shopQueryWrapper } from "@/test-utils/query";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));

const {
  extractVerification,
  marketingFormSchema,
  serverEventsFormSchema,
  serverEventsPatch,
  shopMarketingSchema,
} = await import("../schema");

const actions = await import("../actions/shop.actions");
const { useShopMarketing } = await import("../hooks/use-shop-marketing");

describe("marketing data", () => {
  beforeEach(() => vi.clearAllMocks());

  it("reads and patches /v1/shop/marketing", async () => {
    apiData.mockResolvedValue(MARKETING);
    expect(await actions.getShopMarketingAction()).toEqual(MARKETING);
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual(["/v1/shop/marketing", { method: "GET" }]);
    await actions.updateShopMarketingAction({ ga4_id: null });
    expect(apiData.mock.calls[1].slice(0, 2)).toEqual([
      "/v1/shop/marketing",
      { method: "PATCH", body: JSON.stringify({ ga4_id: null }) },
    ]);
    const contract = contractKeys("/v1/shop/marketing", "get");
    expect(Object.keys(shopMarketingSchema.shape).sort()).toEqual(contract);
    expect(shopMarketingSchema.parse(MARKETING)).toEqual(MARKETING);
  });

  it("parses the stage 3 shape and defaults it for an older API", () => {
    expect(shopMarketingSchema.parse(MARKETING_TUMBUH)).toEqual(MARKETING_TUMBUH);
    const old = {
      ga4_id: null,
      meta_pixel_id: null,
      tiktok_pixel_id: null,
      google_site_verification: null,
    };
    expect(shopMarketingSchema.parse(old)).toEqual({
      ...old,
      bing_site_verification: null,
      meta_test_event_code: null,
      meta_capi_token_set: false,
      tiktok_events_token_set: false,
      server_events: { meta: null, tiktok: null },
      features: { server_events: false, seo_overrides: false, catalog_feed: false },
      feed_urls: null,
    });
    expect(
      shopMarketingSchema.safeParse({ ...MARKETING_TUMBUH, features: { server_events: true } })
        .success
    ).toBe(false);
  });

  it("builds the Conversions API patch: typed tokens set, blank tokens stay absent", () => {
    const values = (v: object) =>
      serverEventsFormSchema.parse({
        meta_capi_token: "",
        tiktok_events_token: "",
        meta_test_event_code: "",
        ...v,
      });
    expect(serverEventsPatch(values({}), { meta_test_event_code: null })).toEqual({});
    expect(
      serverEventsPatch(values({ meta_capi_token: " EAAB123 " }), { meta_test_event_code: null })
    ).toEqual({ meta_capi_token: "EAAB123" });
    expect(
      serverEventsPatch(values({ tiktok_events_token: "tt-token" }), {
        meta_test_event_code: null,
      })
    ).toEqual({ tiktok_events_token: "tt-token" });
    expect(
      serverEventsPatch(values({ meta_test_event_code: "TEST99" }), {
        meta_test_event_code: "TEST1",
      })
    ).toEqual({ meta_test_event_code: "TEST99" });
    expect(serverEventsPatch(values({}), { meta_test_event_code: "TEST1" })).toEqual({
      meta_test_event_code: null,
    });
    expect(
      serverEventsFormSchema.safeParse({
        meta_capi_token: "",
        tiktok_events_token: "",
        meta_test_event_code: "bad code!",
      }).success
    ).toBe(false);
  });

  it("sends a cleared token as null", async () => {
    apiData.mockResolvedValue(MARKETING);
    await actions.updateShopMarketingAction({ meta_capi_token: null });
    expect(apiData.mock.calls[0][1]).toEqual({
      method: "PATCH",
      body: JSON.stringify({ meta_capi_token: null }),
    });
  });

  it("validates and normalises each field", () => {
    const parse = (v: object) =>
      marketingFormSchema.safeParse({
        ga4_id: "",
        meta_pixel_id: "",
        tiktok_pixel_id: "",
        google_site_verification: "",
        bing_site_verification: "",
        ...v,
      });
    expect(parse({}).data).toEqual({
      ga4_id: null,
      meta_pixel_id: null,
      tiktok_pixel_id: null,
      google_site_verification: null,
      bing_site_verification: null,
    });
    expect(parse({ ga4_id: " g-abc123 " }).data?.ga4_id).toBe("G-ABC123");
    expect(parse({ ga4_id: "UA-1" }).success).toBe(false);
    expect(parse({ meta_pixel_id: "1234567890" }).success).toBe(true);
    expect(parse({ meta_pixel_id: "123" }).success).toBe(false);
    expect(parse({ tiktok_pixel_id: "c1a2b3c4d5e6f7g" }).data?.tiktok_pixel_id).toBe(
      "C1A2B3C4D5E6F7G"
    );
    expect(parse({ tiktok_pixel_id: "short" }).success).toBe(false);
    expect(parse({ google_site_verification: "abc" }).success).toBe(false);
    expect(parse({ google_site_verification: "abcdefghij_-" }).success).toBe(true);
    const bing = "0123456789abcdef0123456789ABCDEF";
    expect(parse({ bing_site_verification: bing }).data?.bing_site_verification).toBe(bing);
    expect(
      parse({ bing_site_verification: `<meta name="msvalidate.01" content="${bing}" />` }).data
        ?.bing_site_verification
    ).toBe(bing);
    expect(parse({ bing_site_verification: "abc" }).success).toBe(false);
    expect(parse({ bing_site_verification: "g".repeat(32) }).success).toBe(false);
  });

  it("extracts the content of a pasted meta tag", () => {
    expect(
      extractVerification('<meta name="google-site-verification" content="abcdefghij123" />')
    ).toBe("abcdefghij123");
    expect(extractVerification("  plainCode123  ")).toBe("plainCode123");
    expect(extractVerification("<meta nothing>")).toBe("<meta nothing>");
  });

  it("loads the marketing ids", async () => {
    apiData.mockResolvedValue(MARKETING);
    const { wrapper } = shopQueryWrapper();
    const read = renderHook(() => useShopMarketing(), { wrapper });
    await waitFor(() => expect(read.result.current.data).toEqual(MARKETING));
  });
});

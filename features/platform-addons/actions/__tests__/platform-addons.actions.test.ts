import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ADDON, OPERATOR_PURCHASE } from "@/test-utils/fixtures/addon";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));

const actions = await import("../platform-addons.actions");
const sent = () => apiData.mock.calls.map((c) => c.slice(0, 2));
const { attachment_urls: _, ...RAW } = OPERATOR_PURCHASE;

describe("platform add-on actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("MEDIA_BASE_URL", "https://media.test/");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("lists the queue and reads one purchase with attachment links", async () => {
    apiData.mockResolvedValueOnce({ items: [], total: 0 });
    await actions.listQueueAction({ page: 1, page_size: 20, status: "queued,in_progress" });
    apiData.mockResolvedValueOnce(RAW);
    expect(await actions.getOperatorPurchaseAction("p1")).toEqual(OPERATOR_PURCHASE);
    expect(sent()).toEqual([
      [
        "/v1/platform/addon-purchases",
        { method: "GET", params: { page: 1, page_size: 20, status: "queued,in_progress" } },
      ],
      ["/v1/platform/addon-purchases/p1", { method: "GET" }],
    ]);
  });

  it("moves a purchase and saves its note", async () => {
    apiData.mockResolvedValue(RAW);
    await actions.startPurchaseAction("p1");
    await actions.finishPurchaseAction("p1");
    await actions.cancelOperatorPurchaseAction("p1", "Akses tidak diberikan");
    const saved = await actions.saveNoteAction("p1", "Sudah dihubungi");
    expect(saved).toEqual({ ok: true, data: OPERATOR_PURCHASE });
    expect(sent()).toEqual([
      ["/v1/platform/addon-purchases/p1/start", { method: "POST" }],
      ["/v1/platform/addon-purchases/p1/done", { method: "POST" }],
      [
        "/v1/platform/addon-purchases/p1/cancel",
        { method: "POST", body: JSON.stringify({ reason: "Akses tidak diberikan" }) },
      ],
      [
        "/v1/platform/addon-purchases/p1/note",
        { method: "PUT", body: JSON.stringify({ note: "Sudah dihubungi" }) },
      ],
    ]);
  });

  it("reads, creates and updates the catalog", async () => {
    apiData.mockResolvedValueOnce({ items: [ADDON] });
    expect(await actions.listCatalogAction()).toEqual([ADDON]);
    apiData.mockResolvedValue(ADDON);
    const { id: _id, ...body } = ADDON;
    await actions.createAddonAction(body);
    await actions.updateAddonAction("a1", body);
    expect(sent()).toEqual([
      ["/v1/platform/addons", { method: "GET" }],
      ["/v1/platform/addons", { method: "POST", body: JSON.stringify(body) }],
      ["/v1/platform/addons/a1", { method: "PATCH", body: JSON.stringify(body) }],
    ]);
  });
});

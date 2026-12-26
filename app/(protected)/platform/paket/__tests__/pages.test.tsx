import { notFound } from "next/navigation";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/features/platform-plans/components/plans-page", () => ({ PlansPage: () => null }));
vi.mock("@/features/platform-plans/components/plan-detail-page", () => ({
  PlanDetailPage: () => null,
}));

const { default: List } = await import("../page");
const { default: Detail } = await import("../[code]/page");
const all = async () => [List(), await Detail({ params: Promise.resolve({ code: "mulai" }) })];

describe("/platform/paket", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("is not found in a single-shop deployment", async () => {
    vi.stubEnv("SINGLE_SHOP", "true");
    await all();
    expect(notFound).toHaveBeenCalledTimes(2);
  });

  it("renders otherwise", async () => {
    vi.stubEnv("SINGLE_SHOP", "false");
    for (const page of await all()) expect(page).toBeTruthy();
    expect(notFound).not.toHaveBeenCalled();
  });
});

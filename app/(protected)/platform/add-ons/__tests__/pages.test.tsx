import { notFound } from "next/navigation";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/features/platform-addons/components/platform-addons-page", () => ({
  PlatformAddonsPage: () => null,
}));
vi.mock("@/features/platform-addons/components/operator-purchase-page", () => ({
  OperatorPurchasePage: () => null,
}));
vi.mock("@/features/platform-addons/components/addon-form", () => ({
  AddonFormPage: () => null,
}));

const { default: List } = await import("../page");
const { default: Detail } = await import("../[id]/page");
const { default: New } = await import("../katalog/baru/page");
const { default: Edit } = await import("../katalog/[id]/page");
const all = async () => [
  List(),
  New(),
  await Detail({ params: Promise.resolve({ id: "x" }) }),
  await Edit({ params: Promise.resolve({ id: "x" }) }),
];

describe("/platform/add-ons", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("is not found in a single-shop deployment", async () => {
    vi.stubEnv("SINGLE_SHOP", "true");
    await all();
    expect(notFound).toHaveBeenCalledTimes(4);
  });

  it("renders otherwise", async () => {
    vi.stubEnv("SINGLE_SHOP", "false");
    for (const page of await all()) expect(page).toBeTruthy();
    expect(notFound).not.toHaveBeenCalled();
  });
});

import { notFound } from "next/navigation";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/features/platform-themes/components/platform-themes-page", () => ({
  PlatformThemesPage: () => null,
}));
vi.mock("@/features/platform-themes/components/import-theme-page", () => ({
  ImportThemePage: () => null,
}));
vi.mock("@/features/platform-themes/components/theme-detail-page", () => ({
  ThemeDetailPage: () => null,
}));

const { default: List } = await import("../page");
const { default: Import } = await import("../impor/page");
const { default: Detail } = await import("../[id]/page");
const all = async () => [List(), Import(), await Detail({ params: Promise.resolve({ id: "x" }) })];

describe("/platform/tema", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("is not found in a single-shop deployment", async () => {
    vi.stubEnv("SINGLE_SHOP", "true");
    await all();
    expect(notFound).toHaveBeenCalledTimes(3);
  });

  it("renders otherwise", async () => {
    vi.stubEnv("SINGLE_SHOP", "false");
    for (const page of await all()) expect(page).toBeTruthy();
    expect(notFound).not.toHaveBeenCalled();
  });
});

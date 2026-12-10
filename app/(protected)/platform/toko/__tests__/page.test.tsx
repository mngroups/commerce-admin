import { notFound } from "next/navigation";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/features/platform-shops/components/platform-shops-page", () => ({
  PlatformShopsPage: () => null,
}));

const { default: Page } = await import("../page");

describe("/platform/toko", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("is not found in a single-shop deployment", () => {
    vi.stubEnv("SINGLE_SHOP", "true");
    Page();
    expect(notFound).toHaveBeenCalled();
  });

  it("renders the list otherwise", () => {
    vi.stubEnv("SINGLE_SHOP", "false");
    expect(Page()).toBeTruthy();
    expect(notFound).not.toHaveBeenCalled();
  });
});

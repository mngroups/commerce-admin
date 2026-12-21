import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SETTINGS } from "@/test-utils/fixtures/shop";
import { renderShop } from "@/test-utils/render-shop";

const getShopSettingsAction = vi.fn();
vi.mock("@/features/shop/actions/shop.actions", () => ({
  getShopSettingsAction,
  updateShopSettingsAction: vi.fn(),
}));

const { LocalDate, LocalDateTime } = await import("../local-time");

describe("LocalDate / LocalDateTime", () => {
  it("shows times in the open shop's zone once its settings load", async () => {
    getShopSettingsAction.mockResolvedValue({ ...SETTINGS, timezone: "Asia/Jakarta" });
    renderShop(
      <p>
        <LocalDate iso="2026-12-09T16:30:00Z" /> | <LocalDateTime iso="2026-12-10T02:00:00Z" />
      </p>
    );
    expect(await screen.findByText("9 Des 2026 | 10 Des 2026, 09.00 WIB")).toBeInTheDocument();
  });

  it("uses WITA until the settings arrive", () => {
    getShopSettingsAction.mockReturnValue(new Promise(() => {}));
    renderShop(<LocalDateTime iso="2026-12-10T02:00:00Z" />);
    expect(screen.getByText("10 Des 2026, 10.00 WITA")).toBeInTheDocument();
  });
});

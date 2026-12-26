import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SETTINGS } from "@/test-utils/fixtures/shop";
import { renderShop } from "@/test-utils/render-shop";

import { shopSettingsSchema } from "../../schema";

const actions = { getShopSettingsAction: vi.fn() };
vi.mock("../../actions/shop.actions", () => actions);
const { EndedBanner } = await import("../ended-banner");

const closed = (reason: "operator" | "overdue" | "ended") => ({
  ...SETTINGS,
  status: "suspended" as const,
  suspended_reason: reason,
});

describe("EndedBanner", () => {
  beforeEach(() => vi.clearAllMocks());

  it("reads a shop closed because its subscription ended", () => {
    expect(shopSettingsSchema.parse(closed("ended")).suspended_reason).toBe("ended");
  });

  it("says the subscription ended and what the seller can still do", async () => {
    actions.getShopSettingsAction.mockResolvedValue(closed("ended"));
    renderShop(<EndedBanner />);
    expect(await screen.findByText("Langganan berakhir")).toBeVisible();
    expect(
      screen.getByText(
        "Toko sudah ditutup. Data toko masih bisa dilihat dan diunduh, dan tagihan yang belum lunas masih bisa dibayar."
      )
    ).toBeVisible();
  });

  it.each([
    ["an open shop", SETTINGS],
    ["a shop closed for not paying", closed("overdue")],
    ["a shop closed by an operator", closed("operator")],
  ])("stays silent for %s", async (_name, settings) => {
    actions.getShopSettingsAction.mockResolvedValue(settings);
    renderShop(<EndedBanner />);
    await vi.waitFor(() => expect(actions.getShopSettingsAction).toHaveBeenCalled());
    expect(screen.queryByText("Langganan berakhir")).toBeNull();
  });
});

import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SETTINGS } from "@/test-utils/fixtures/shop";
import { renderShop } from "@/test-utils/render-shop";

const actions = { getShopSettingsAction: vi.fn() };
vi.mock("../../actions/shop.actions", () => actions);
const { ProtectionNotice } = await import("../protection-notice");
const { FrozenBanner } = await import("../frozen-banner");

const frozen = (reason: "missed_deadlines" | "refund_failed" | "operator") => ({
  ...SETTINGS,
  orders_frozen: { at: "2026-12-20T00:00:00Z", reason },
});

describe("ProtectionNotice", () => {
  it("shows the frozen banner with its reason", () => {
    renderShop(<ProtectionNotice settings={frozen("refund_failed")} />);
    expect(screen.getByText("Toko sedang tidak menerima pesanan")).toBeVisible();
    expect(screen.getByText(/Dana pembeli gagal dikembalikan/)).toBeVisible();
    expect(
      screen.getByText(/Kembalikan dana pembeli sendiri, lalu hubungi tim Omza/)
    ).toBeVisible();
    expect(screen.getByText("Hubungi tim Omza untuk membuka toko lagi")).toBeVisible();
  });

  it.each([
    ["missed_deadlines", /telat dikirim/],
    ["operator", /Tim Omza menghentikan/],
  ] as const)("words the %s reason", (reason, copy) => {
    renderShop(<ProtectionNotice settings={frozen(reason)} />);
    expect(screen.getByText(copy)).toBeVisible();
  });

  it("lists the masa awal rules for a trial shop and nothing for a graduated one", () => {
    const { unmount } = renderShop(<ProtectionNotice settings={{ ...SETTINGS, in_trial: true }} />);
    expect(screen.getByText("Toko di masa awal")).toBeVisible();
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
    expect(screen.getByText(/Biteship/)).toBeVisible();
    expect(screen.getByText(/Transfer manual tidak ditawarkan/)).toBeVisible();
    expect(screen.getByText(/dalam 3 hari/)).toBeVisible();
    expect(screen.getByText(/20 pesanan/)).toBeVisible();
    expect(screen.getByText(/hanya bisa bayar di tempat \(COD\)/)).toBeVisible();
    expect(screen.getByText(/toko belum bisa menerima pesanan/)).toBeVisible();
    unmount();
    renderShop(<ProtectionNotice settings={SETTINGS} />);
    expect(screen.queryByText("Toko di masa awal")).toBeNull();
    expect(screen.queryByText("Toko sedang tidak menerima pesanan")).toBeNull();
  });

  it("puts the freeze before the trial rules", () => {
    renderShop(<ProtectionNotice settings={{ ...frozen("operator"), in_trial: true }} />);
    expect(screen.queryByText("Toko di masa awal")).toBeNull();
  });
});

describe("FrozenBanner", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows on a frozen shop", async () => {
    actions.getShopSettingsAction.mockResolvedValue(frozen("operator"));
    renderShop(<FrozenBanner />);
    expect(await screen.findByText("Toko sedang tidak menerima pesanan")).toBeVisible();
  });

  it("stays silent for an open shop", async () => {
    actions.getShopSettingsAction.mockResolvedValue({ ...SETTINGS, in_trial: true });
    renderShop(<FrozenBanner />);
    await vi.waitFor(() => expect(actions.getShopSettingsAction).toHaveBeenCalled());
    expect(screen.queryByText("Toko di masa awal")).toBeNull();
    expect(screen.queryByText("Toko sedang tidak menerima pesanan")).toBeNull();
  });
});

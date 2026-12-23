import { REFUND_CONSENT_VERSION } from "@mono/commerce";
import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PAYMENT_ACCOUNT, SHIPPING_ACCOUNT, SHIPPING_SETTINGS } from "@/test-utils/fixtures/shop";
import { renderShop } from "@/test-utils/render-shop";

const consent = { getRefundConsentAction: vi.fn() };
vi.mock("../../actions/refund-consent.actions", () => consent);
const payment = { getPaymentAccountAction: vi.fn() };
vi.mock("../../actions/payment-account.actions", () => payment);
const shipping = { getShippingAccountAction: vi.fn() };
vi.mock("../../actions/shipping-account.actions", () => shipping);

const { CodOnlyWarning } = await import("../cod-only-warning");

const NONE = { required: true, version: REFUND_CONSENT_VERSION, consent: null, current: false };
const STANDING = {
  ...NONE,
  consent: {
    version: REFUND_CONSENT_VERSION,
    accepted_at: "2026-12-23T03:00:00.000Z",
    accepted_by_name: "Sari",
  },
  current: true,
};
const TITLE = "Toko belum bisa menerima pesanan";
const COD = (enabled: boolean) => ({
  available: true,
  settings: {
    ...SHIPPING_SETTINGS,
    account: { ...SHIPPING_ACCOUNT, cod: { enabled, limit: 1_000_000 } },
  },
});

async function settled() {
  await waitFor(() => expect(consent.getRefundConsentAction).toHaveBeenCalled());
  await waitFor(() => expect(payment.getPaymentAccountAction).toHaveBeenCalled());
  await waitFor(() => expect(shipping.getShippingAccountAction).toHaveBeenCalled());
  await new Promise((r) => setTimeout(r, 20));
}

describe("CodOnlyWarning", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    consent.getRefundConsentAction.mockResolvedValue(NONE);
    payment.getPaymentAccountAction.mockResolvedValue({ available: true, account: null });
    shipping.getShippingAccountAction.mockResolvedValue(COD(false));
  });

  it("warns a masa-awal shop with no online payment and COD off", async () => {
    renderShop(<CodOnlyWarning />);
    expect(await screen.findByText(TITLE)).toBeVisible();
  });

  it("also warns when no courier account exists at all", async () => {
    shipping.getShippingAccountAction.mockResolvedValue({ available: false });
    renderShop(<CodOnlyWarning />);
    expect(await screen.findByText(TITLE)).toBeVisible();
  });

  it.each([
    ["COD is on", () => shipping.getShippingAccountAction.mockResolvedValue(COD(true))],
    [
      "online payment works",
      () => {
        payment.getPaymentAccountAction.mockResolvedValue({
          available: true,
          account: PAYMENT_ACCOUNT,
        });
        consent.getRefundConsentAction.mockResolvedValue(STANDING);
      },
    ],
    [
      "the shop graduated",
      () => consent.getRefundConsentAction.mockResolvedValue({ ...NONE, required: false }),
    ],
  ])("stays silent when %s", async (_, arrange) => {
    arrange();
    renderShop(<CodOnlyWarning />);
    await settled();
    expect(screen.queryByText(TITLE)).toBeNull();
  });
});

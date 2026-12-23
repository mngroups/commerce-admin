import { REFUND_CONSENT_VERSION } from "@mono/commerce";
import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PAYMENT_ACCOUNT } from "@/test-utils/fixtures/shop";
import { OWNER, renderShop } from "@/test-utils/render-shop";

const consent = { getRefundConsentAction: vi.fn() };
vi.mock("../../actions/refund-consent.actions", () => consent);
const payment = { getPaymentAccountAction: vi.fn() };
vi.mock("../../actions/payment-account.actions", () => payment);

const { RefundConsentNotice } = await import("../refund-consent-notice");

const NONE = { required: true, version: REFUND_CONSENT_VERSION, consent: null, current: false };
const NOTICE =
  "Pembayaran online belum aktif. Setujui pengembalian dana otomatis di Pengaturan Pembayaran.";

async function settled() {
  await waitFor(() => expect(consent.getRefundConsentAction).toHaveBeenCalled());
  await waitFor(() => expect(payment.getPaymentAccountAction).toHaveBeenCalled());
  await new Promise((r) => setTimeout(r, 20));
}

describe("RefundConsentNotice", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    consent.getRefundConsentAction.mockResolvedValue(NONE);
    payment.getPaymentAccountAction.mockResolvedValue({
      available: true,
      account: PAYMENT_ACCOUNT,
    });
  });

  it("tells a trial shop with a gateway and no consent, linking to the card", async () => {
    renderShop(<RefundConsentNotice />);
    expect(await screen.findByText(NOTICE)).toBeVisible();
    expect(screen.getByRole("link", { name: "Buka Pembayaran" })).toHaveAttribute(
      "href",
      "/pengaturan/pembayaran#refund-consent"
    );
  });

  it.each([
    [
      "no gateway",
      () => payment.getPaymentAccountAction.mockResolvedValue({ available: true, account: null }),
    ],
    [
      "gateway unavailable",
      () => payment.getPaymentAccountAction.mockResolvedValue({ available: false }),
    ],
    [
      "a graduated shop",
      () => consent.getRefundConsentAction.mockResolvedValue({ ...NONE, required: false }),
    ],
    [
      "a standing consent",
      () =>
        consent.getRefundConsentAction.mockResolvedValue({
          ...NONE,
          current: true,
          consent: {
            version: REFUND_CONSENT_VERSION,
            accepted_at: "2026-12-23T00:00:00Z",
            accepted_by_name: "S",
          },
        }),
    ],
  ])("says nothing for %s", async (_name, arrange) => {
    arrange();
    renderShop(<RefundConsentNotice />);
    await settled();
    expect(screen.queryByText(NOTICE)).not.toBeInTheDocument();
  });

  it("says nothing to staff without the permission", async () => {
    renderShop(<RefundConsentNotice />, {
      permissions: OWNER.filter((p) => p !== "shop.settings:manage"),
    });
    await new Promise((r) => setTimeout(r, 20));
    expect(consent.getRefundConsentAction).not.toHaveBeenCalled();
    expect(screen.queryByText(NOTICE)).not.toBeInTheDocument();
  });
});

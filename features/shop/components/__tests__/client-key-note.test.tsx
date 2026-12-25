import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PAYMENT_ACCOUNT } from "@/test-utils/fixtures/shop";
import { renderShop } from "@/test-utils/render-shop";

const payment = { getPaymentAccountAction: vi.fn() };
vi.mock("../../actions/payment-account.actions", () => payment);

const { ClientKeyNote } = await import("../client-key-note");

const TITLE = "Pembeli masih membayar di halaman Midtrans";
const MIDTRANS = { ...PAYMENT_ACCOUNT, provider: "midtrans" as const };

async function settled() {
  await waitFor(() => expect(payment.getPaymentAccountAction).toHaveBeenCalled());
  await new Promise((r) => setTimeout(r, 20));
}

describe("ClientKeyNote", () => {
  beforeEach(() => vi.clearAllMocks());

  it("asks a Midtrans shop without a Client Key to add one", async () => {
    payment.getPaymentAccountAction.mockResolvedValue({ available: true, account: MIDTRANS });
    renderShop(<ClientKeyNote />);
    expect(await screen.findByText(TITLE)).toBeInTheDocument();
    expect(screen.getByText(/Tambahkan Client Key/)).toBeInTheDocument();
  });

  it("links to Pembayaran when asked", async () => {
    payment.getPaymentAccountAction.mockResolvedValue({ available: true, account: MIDTRANS });
    renderShop(<ClientKeyNote linkToPayment />);
    expect(await screen.findByRole("link", { name: "Buka Pembayaran" })).toHaveAttribute(
      "href",
      "/pengaturan/pembayaran"
    );
  });

  it.each([
    ["Midtrans with a Client Key", { available: true, account: { ...MIDTRANS, client_key: "k" } }],
    ["Xendit", { available: true, account: PAYMENT_ACCOUNT }],
    ["no account", { available: true, account: null }],
    ["gateways unavailable", { available: false }],
  ])("stays hidden for %s", async (_why, state) => {
    payment.getPaymentAccountAction.mockResolvedValue(state);
    renderShop(<ClientKeyNote />);
    await settled();
    expect(screen.queryByText(TITLE)).not.toBeInTheDocument();
  });
});

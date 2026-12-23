import { REFUND_CONSENT_TEXT, REFUND_CONSENT_VERSION } from "@mono/commerce";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { waitForModalClosed } from "@/test-utils/modal";
import { fail, ok } from "@/test-utils/query";
import { OWNER, renderShop } from "@/test-utils/render-shop";

const actions = {
  getRefundConsentAction: vi.fn(),
  acceptRefundConsentAction: vi.fn(),
  withdrawRefundConsentAction: vi.fn(),
};
vi.mock("../../actions/refund-consent.actions", () => actions);

const { RefundConsentCard } = await import("../refund-consent-card");

const user = () => userEvent.setup({ pointerEventsCheck: 0 });
const NONE = { required: true, version: REFUND_CONSENT_VERSION, consent: null, current: false };
const STANDING = {
  required: true,
  version: REFUND_CONSENT_VERSION,
  consent: {
    version: REFUND_CONSENT_VERSION,
    accepted_at: "2026-12-23T03:00:00.000Z",
    accepted_by_name: "Sari",
  },
  current: true,
};
const OLD = {
  ...STANDING,
  consent: { ...STANDING.consent, version: "2026-11-01" },
  current: false,
};

/** The card once its data has loaded (the skeleton is gone). */
async function card() {
  const region = await screen.findByRole("region", { name: "Persetujuan pengembalian dana" });
  await waitFor(() =>
    expect(within(region).queryByTestId("refund-consent-skeleton")).not.toBeInTheDocument()
  );
  return region;
}

describe("RefundConsentCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.location.hash = "";
    actions.getRefundConsentAction.mockResolvedValue(NONE);
  });

  it("shows a skeleton, then the full text from the package, rendered as markdown", async () => {
    renderShop(<RefundConsentCard />);
    expect(screen.getByTestId("refund-consent-skeleton")).toBeInTheDocument();
    const region = await card();
    const text = within(region).getByTestId("consent-text");
    expect(text.querySelector("strong")).toHaveTextContent(
      "Persetujuan pengembalian dana otomatis"
    );
    const items = text.querySelectorAll("ol > li");
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent(/^membatalkan pesanan yang sudah dibayar/);
    const lastLine = REFUND_CONSENT_TEXT.split("\n\n").at(-1) as string;
    expect(text).toHaveTextContent(lastLine.slice(0, 40));
  });

  it("gates Setujui on the checkbox, then accepts the shown version", async () => {
    actions.acceptRefundConsentAction.mockResolvedValue(ok(STANDING));
    renderShop(<RefundConsentCard />);
    const region = await card();
    const approve = within(region).getByRole("button", { name: "Setujui" });
    expect(approve).toBeDisabled();
    const box = within(region).getByLabelText("Saya sudah membaca dan menyetujui persetujuan ini");
    await user().click(box);
    expect(approve).toBeEnabled();
    await user().click(box);
    expect(approve).toBeDisabled();
    await user().click(box);
    await user().click(approve);
    await waitFor(() =>
      expect(actions.acceptRefundConsentAction).toHaveBeenCalledWith(REFUND_CONSENT_VERSION)
    );
    expect(await within(region).findByText(/Disetujui oleh Sari pada/)).toHaveTextContent(
      `(versi ${REFUND_CONSENT_VERSION})`
    );
    expect(within(region).getByRole("button", { name: "Tarik persetujuan" })).toBeVisible();
  });

  it("says why when the API refuses", async () => {
    actions.acceptRefundConsentAction.mockResolvedValue(fail("Versi persetujuan sudah usang", 409));
    renderShop(<RefundConsentCard />);
    const region = await card();
    await user().click(within(region).getByRole("checkbox"));
    await user().click(within(region).getByRole("button", { name: "Setujui" }));
    expect(await screen.findByText("Versi persetujuan sudah usang")).toBeVisible();
  });

  it("shows the standing consent, its text on request, and no accept form", async () => {
    actions.getRefundConsentAction.mockResolvedValue(STANDING);
    renderShop(<RefundConsentCard />);
    const region = await card();
    expect(await within(region).findByText(/Disetujui oleh Sari pada/)).toBeVisible();
    expect(within(region).queryByRole("button", { name: "Setujui" })).not.toBeInTheDocument();
    expect(screen.queryByTestId("consent-text")).not.toBeInTheDocument();
    await user().click(within(region).getByRole("button", { name: "Lihat isi persetujuan" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByTestId("consent-text")).toBeVisible();
    await user().click(within(dialog).getByTestId("consent-close"));
    await waitForModalClosed();
  });

  it("withdraws only after the confirm modal", async () => {
    actions.getRefundConsentAction.mockResolvedValueOnce(STANDING).mockResolvedValue({ ...NONE });
    actions.withdrawRefundConsentAction.mockResolvedValue(ok(null));
    renderShop(<RefundConsentCard />);
    const region = await card();
    await user().click(await within(region).findByRole("button", { name: "Tarik persetujuan" }));
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText(
        "Setelah ditarik, toko hanya menerima bayar di tempat (COD). Pesanan yang sudah dibayar tetap dikembalikan dananya jika terlambat dikirim."
      )
    ).toBeVisible();
    expect(actions.withdrawRefundConsentAction).not.toHaveBeenCalled();
    await user().click(within(dialog).getByRole("button", { name: "Tarik persetujuan" }));
    await waitFor(() => expect(actions.withdrawRefundConsentAction).toHaveBeenCalledOnce());
    await waitForModalClosed();
    expect(await within(region).findByRole("button", { name: "Setujui" })).toBeVisible();
  });

  it("keeps the older consent and asks for the new version", async () => {
    actions.getRefundConsentAction.mockResolvedValue(OLD);
    renderShop(<RefundConsentCard />);
    const region = await card();
    expect(await within(region).findByText("Ada versi baru persetujuan")).toBeVisible();
    expect(within(region).getByText(/Disetujui oleh Sari pada/)).toHaveTextContent(
      "(versi 2026-11-01)"
    );
    expect(within(region).getByRole("button", { name: "Tarik persetujuan" })).toBeVisible();
    expect(within(region).getByRole("button", { name: "Setujui" })).toBeDisabled();
  });

  it("is hidden for a graduated shop", async () => {
    actions.getRefundConsentAction.mockResolvedValue({ ...NONE, required: false });
    renderShop(<RefundConsentCard />);
    await waitFor(() => expect(actions.getRefundConsentAction).toHaveBeenCalled());
    await waitFor(() =>
      expect(screen.queryByTestId("refund-consent-skeleton")).not.toBeInTheDocument()
    );
    expect(
      screen.queryByRole("region", { name: "Persetujuan pengembalian dana" })
    ).not.toBeInTheDocument();
  });

  it("is hidden, and not fetched, for staff without the permission", () => {
    renderShop(<RefundConsentCard />, {
      permissions: OWNER.filter((p) => p !== "shop.settings:manage"),
    });
    expect(
      screen.queryByRole("region", { name: "Persetujuan pengembalian dana" })
    ).not.toBeInTheDocument();
    expect(actions.getRefundConsentAction).not.toHaveBeenCalled();
  });

  it("offers a retry when loading fails", async () => {
    actions.getRefundConsentAction.mockRejectedValueOnce(new Error("x")).mockResolvedValue(NONE);
    renderShop(<RefundConsentCard />);
    await user().click(await screen.findByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByRole("button", { name: "Setujui" })).toBeVisible();
  });

  it("scrolls to itself when opened from a #refund-consent link", async () => {
    const scrollIntoView = vi.fn();
    window.HTMLElement.prototype.scrollIntoView = scrollIntoView;
    window.location.hash = "#refund-consent";
    renderShop(<RefundConsentCard />);
    await card();
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalled());
  });
});

describe("RefundConsentCard after a conflict", () => {
  it("reads the consent again when accepting is refused", async () => {
    vi.clearAllMocks();
    actions.getRefundConsentAction.mockResolvedValue(NONE);
    actions.acceptRefundConsentAction.mockResolvedValue(fail("Persetujuan sudah berlaku", 409));
    renderShop(<RefundConsentCard />);
    const region = await card();
    await user().click(within(region).getByRole("checkbox"));
    actions.getRefundConsentAction.mockResolvedValue(STANDING);
    await user().click(within(region).getByRole("button", { name: "Setujui" }));
    expect(await within(region).findByText(/Disetujui oleh Sari pada/)).toBeVisible();
    expect(actions.getRefundConsentAction).toHaveBeenCalledTimes(2);
  });
});

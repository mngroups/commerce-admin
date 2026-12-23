import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PROTECTION } from "@/test-utils/fixtures/protection";
import { waitForModalClosed } from "@/test-utils/modal";
import { fail, ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

const actions = { getProtectionAction: vi.fn(), setProtectionAction: vi.fn() };
vi.mock("../../actions/platform-shops.actions", () => actions);

const { ProtectionCard } = await import("../protection-card");

const user = () => userEvent.setup({ pointerEventsCheck: 0 });
const card = () => screen.findByRole("region", { name: "Perlindungan pembeli" });
const FROZEN = { at: "2026-12-21T03:00:00.000Z", reason: "missed_deadlines" as const };

describe("ProtectionCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.getProtectionAction.mockResolvedValue(PROTECTION);
  });

  it("shows masa awal with the counts, and a skeleton while loading", async () => {
    renderShop(<ProtectionCard shopId="s1" />);
    expect(screen.getByTestId("protection-skeleton")).toBeInTheDocument();
    const region = await card();
    expect(await within(region).findByText("Masa awal")).toBeInTheDocument();
    expect(within(region).getByText("Pesanan sampai").nextSibling).toHaveTextContent("7");
    expect(within(region).getByText("Keterlambatan 30 hari").nextSibling).toHaveTextContent("2");
    expect(within(region).getByText(/1 diminta · 3 berhasil · 2 gagal · 1 manual/)).toBeVisible();
    expect(within(region).getByText("Tidak dibekukan")).toBeInTheDocument();
    expect(within(region).getByText("Belum ada riwayat")).toBeInTheDocument();
    expect(within(region).getByRole("button", { name: "Luluskan" })).toBeInTheDocument();
    expect(within(region).getByRole("button", { name: "Bekukan" })).toBeInTheDocument();
    expect(within(region).queryByRole("button", { name: "Buka lagi" })).not.toBeInTheDocument();
  });

  it("shows a graduated, frozen shop with its quota problem and history", async () => {
    actions.getProtectionAction.mockResolvedValue({
      ...PROTECTION,
      in_trial: false,
      trial_graduated_at: "2026-12-10T03:00:00.000Z",
      frozen: FROZEN,
      quota_problem: { since: "2026-12-22T03:00:00.000Z" },
      events: [
        {
          action: "freeze",
          reason: "missed_deadlines",
          note: "Telat terus",
          actor: "Operator A",
          created_at: "2026-12-21T03:00:00.000Z",
        },
        {
          action: "mystery",
          reason: null,
          note: "",
          actor: "system",
          created_at: "2026-12-20T03:00:00.000Z",
        },
      ],
    });
    renderShop(<ProtectionCard shopId="s1" />);
    const region = await card();
    expect(await within(region).findByText("Lulus")).toBeInTheDocument();
    expect(within(region).getByText("10 Des 2026")).toBeInTheDocument();
    expect(within(region).getByText("Dibekukan")).toBeInTheDocument();
    expect(within(region).getAllByText(/Terlalu banyak pesanan telat dikirim/)).toHaveLength(2);
    expect(within(region).getByText(/Habis sejak/)).toBeInTheDocument();
    expect(within(region).getByText("Telat terus")).toBeInTheDocument();
    expect(within(region).getByText("mystery")).toBeInTheDocument();
    expect(within(region).getByRole("button", { name: "Kembalikan ke masa awal" })).toBeVisible();
    expect(within(region).getByRole("button", { name: "Buka lagi" })).toBeVisible();
  });

  it("shows the refund consent state, version and history", async () => {
    actions.getProtectionAction.mockResolvedValue({
      ...PROTECTION,
      consent: {
        current: false,
        latest_version: "2026-12-22",
        history: [
          {
            version: "2026-12-01",
            accepted_at: "2026-12-02T03:00:00.000Z",
            accepted_by_name: "Sari",
            withdrawn_at: "2026-12-05T03:00:00.000Z",
            withdrawn_by_name: "Sari W",
          },
          {
            version: "2026-12-22",
            accepted_at: "2026-12-23T03:00:00.000Z",
            accepted_by_name: "Sari",
            withdrawn_at: null,
            withdrawn_by_name: null,
          },
        ],
      },
    });
    renderShop(<ProtectionCard shopId="s1" />);
    const region = await card();
    expect(await within(region).findByText("Belum berlaku")).toBeVisible();
    expect(within(region).getByText("Versi terbaru 2026-12-22")).toBeVisible();
    expect(within(region).getByText("Versi 2026-12-01")).toBeVisible();
    expect(within(region).getByText(/Ditarik Sari W/)).toBeVisible();
    expect(within(region).getAllByText(/Disetujui Sari/)).toHaveLength(2);
  });

  it("says a graduated shop needs no consent, but a trial shop without one is warned", async () => {
    actions.getProtectionAction.mockResolvedValue({ ...PROTECTION, in_trial: false });
    const { unmount } = renderShop(<ProtectionCard shopId="s1" />);
    expect(await within(await card()).findByText("Tidak diperlukan")).toBeVisible();
    expect(within(await card()).queryByText("Belum berlaku")).not.toBeInTheDocument();
    unmount();
    actions.getProtectionAction.mockResolvedValue(PROTECTION);
    renderShop(<ProtectionCard shopId="s1" />);
    expect(await within(await card()).findByText("Belum berlaku")).toBeVisible();
  });

  it("says so when no consent was ever given", async () => {
    renderShop(<ProtectionCard shopId="s1" />);
    const region = await card();
    expect(await within(region).findByText("Belum ada persetujuan")).toBeVisible();
  });

  it("each action needs a note", async () => {
    actions.getProtectionAction.mockResolvedValue({ ...PROTECTION, frozen: FROZEN });
    renderShop(<ProtectionCard shopId="s1" />);
    await user().click(await screen.findByRole("button", { name: "Buka lagi" }));
    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.getByRole("button", { name: "Simpan" })).toBeDisabled();
    await user().type(dialog.getByRole("textbox", { name: /Catatan/ }), "  ");
    expect(dialog.getByRole("button", { name: "Simpan" })).toBeDisabled();
    await user().type(dialog.getByRole("textbox", { name: /Catatan/ }), "Sudah beres");
    await waitFor(() => expect(dialog.getByRole("button", { name: "Simpan" })).toBeEnabled());
  });

  it("freezes with the note and shows the answer", async () => {
    actions.setProtectionAction.mockResolvedValue(ok({ ...PROTECTION, frozen: FROZEN }));
    renderShop(<ProtectionCard shopId="s1" />);
    await user().click(await screen.findByRole("button", { name: "Bekukan" }));
    const dialog = within(await screen.findByRole("dialog"));
    await user().type(dialog.getByRole("textbox", { name: /Catatan/ }), "Banyak komplain");
    await waitFor(() => expect(dialog.getByRole("button", { name: "Simpan" })).toBeEnabled());
    await user().click(dialog.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.setProtectionAction).toHaveBeenCalledWith("s1", {
        action: "freeze",
        note: "Banyak komplain",
      })
    );
    await waitForModalClosed();
    expect(
      await screen.findByRole("button", { name: "Buka lagi", hidden: true })
    ).toBeInTheDocument();
  });

  it.each([
    ["Luluskan", "graduate"],
    ["Kembalikan ke masa awal", "trial"],
  ])("%s sends %s", async (label, action) => {
    actions.getProtectionAction.mockResolvedValue({
      ...PROTECTION,
      in_trial: label === "Luluskan",
    });
    actions.setProtectionAction.mockResolvedValue(ok(PROTECTION));
    renderShop(<ProtectionCard shopId="s1" />);
    await user().click(await screen.findByRole("button", { name: label }));
    const dialog = within(await screen.findByRole("dialog"));
    await user().type(dialog.getByRole("textbox", { name: /Catatan/ }), "Alasan");
    await waitFor(() => expect(dialog.getByRole("button", { name: "Simpan" })).toBeEnabled());
    await user().click(dialog.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.setProtectionAction).toHaveBeenCalledWith("s1", { action, note: "Alasan" })
    );
  });

  it("keeps the modal open and says why when the API refuses", async () => {
    actions.setProtectionAction.mockResolvedValue(fail("Toko sudah dibekukan", 409));
    renderShop(<ProtectionCard shopId="s1" />);
    await user().click(await screen.findByRole("button", { name: "Bekukan" }));
    const dialog = within(await screen.findByRole("dialog"));
    await user().type(dialog.getByRole("textbox", { name: /Catatan/ }), "x");
    await waitFor(() => expect(dialog.getByRole("button", { name: "Simpan" })).toBeEnabled());
    await user().click(dialog.getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(actions.setProtectionAction).toHaveBeenCalled());
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("offers a retry when loading fails", async () => {
    actions.getProtectionAction.mockRejectedValueOnce(new Error("boom"));
    renderShop(<ProtectionCard shopId="s1" />);
    await user().click(await screen.findByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByText("Masa awal")).toBeInTheDocument();
  });
});

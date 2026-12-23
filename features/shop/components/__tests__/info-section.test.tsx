import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { OPEN_PLAN, SHOP_PLAN } from "@/test-utils/fixtures/plan";
import { fail, ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

const actions = { getShopInfoAction: vi.fn(), updateShopInfoAction: vi.fn() };
vi.mock("../../actions/shop.actions", () => actions);
const getShopPlanAction = vi.fn();
vi.mock("@/features/plan/actions/plan.actions", () => ({ getShopPlanAction }));

const { InfoSection } = await import("../info-section");

const EMPTY = { story: null, shipping_policy: null, return_policy: null, faq: [] };
const FULL = {
  story: "Toko kopi sejak 2019",
  shipping_policy: { processing_days: 2, note: "Dikirim Senin–Jumat" },
  return_policy: { accepted: true, days: 7, fee_paid_by: "buyer", conditions: "Segel utuh" },
  faq: [{ question: "Ada COD?", answer: "Ada." }],
};

const card = async () => screen.findByRole("region", { name: "Info toko & visibilitas AI" });
const save = (r: HTMLElement) => userEvent.click(within(r).getByRole("button", { name: "Simpan" }));

describe("InfoSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getShopPlanAction.mockResolvedValue(OPEN_PLAN);
    actions.getShopInfoAction.mockResolvedValue({ info: FULL, locked: false });
    actions.updateShopInfoAction.mockImplementation(async (info) => ok({ info, locked: false }));
  });

  it("shows the saved info, the help copy and the story counter", async () => {
    renderShop(<InfoSection />);
    const r = await card();
    expect(within(r).getByLabelText("Cerita toko")).toHaveValue("Toko kopi sejak 2019");
    expect(within(r).getByText("20/3000")).toBeInTheDocument();
    expect(within(r).getByLabelText(/Lama proses/)).toHaveValue("2");
    expect(within(r).getByLabelText("Syarat retur")).toHaveValue("Segel utuh");
    expect(within(r).getByLabelText("Pertanyaan 1")).toHaveValue("Ada COD?");
    expect(
      within(r).getByText(/memudahkan Google dan asisten AI \(ChatGPT, Gemini, Perplexity\)/)
    ).toBeInTheDocument();
    expect(within(r).getByRole("button", { name: "Simpan" })).toBeDisabled();
  });

  it("is hidden without shop.settings:manage", () => {
    renderShop(<InfoSection />, { permissions: [] });
    expect(
      screen.queryByRole("region", { name: "Info toko & visibilitas AI" })
    ).not.toBeInTheDocument();
  });

  it("shows an error when loading fails", async () => {
    actions.getShopInfoAction.mockRejectedValue(new Error("x"));
    renderShop(<InfoSection />);
    expect(await screen.findByText("Gagal memuat info toko")).toBeInTheDocument();
  });

  it("hides the return details until returns are accepted", async () => {
    actions.getShopInfoAction.mockResolvedValue({ info: EMPTY, locked: false });
    renderShop(<InfoSection />);
    const r = await card();
    expect(within(r).queryByLabelText(/Lama retur/)).not.toBeInTheDocument();
    await userEvent.click(within(r).getByRole("switch", { name: "Terima retur" }));
    expect(within(r).getByLabelText(/Lama retur/)).toBeInTheDocument();
    expect(within(r).getByLabelText("Ongkir retur ditanggung")).toBeInTheDocument();
  });

  it("validates days and saves the whole info body", async () => {
    renderShop(<InfoSection />);
    const r = await card();
    const days = within(r).getByLabelText(/Lama proses/);
    await userEvent.clear(days);
    await userEvent.type(days, "20");
    expect(await within(r).findByText("Lama proses 0–14 hari")).toBeInTheDocument();
    expect(within(r).getByRole("button", { name: "Simpan" })).toBeDisabled();
    await userEvent.clear(days);
    await userEvent.type(days, "3");
    await userEvent.click(within(r).getByRole("button", { name: "Tambah pertanyaan" }));
    await userEvent.type(within(r).getByLabelText("Pertanyaan 2"), "Bisa kirim ke luar kota?");
    await userEvent.type(within(r).getByLabelText("Jawaban 2"), "Bisa.");
    await waitFor(() => expect(within(r).getByRole("button", { name: "Simpan" })).toBeEnabled());
    await save(r);
    await waitFor(() =>
      expect(actions.updateShopInfoAction).toHaveBeenCalledWith({
        ...FULL,
        shipping_policy: { processing_days: 3, note: "Dikirim Senin–Jumat" },
        faq: [...FULL.faq, { question: "Bisa kirim ke luar kota?", answer: "Bisa." }],
      })
    );
    expect(await screen.findByText("Info toko disimpan")).toBeInTheDocument();
  });

  it("reorders and removes FAQ items before saving", async () => {
    actions.getShopInfoAction.mockResolvedValue({
      info: {
        ...FULL,
        faq: [
          { question: "Satu?", answer: "1" },
          { question: "Dua?", answer: "2" },
        ],
      },
      locked: false,
    });
    renderShop(<InfoSection />);
    const r = await card();
    await userEvent.click(within(r).getByRole("button", { name: "Turunkan pertanyaan 1" }));
    expect(within(r).getByLabelText("Pertanyaan 1")).toHaveValue("Dua?");
    await userEvent.click(within(r).getByRole("button", { name: "Hapus pertanyaan 2" }));
    await save(r);
    await waitFor(() =>
      expect(actions.updateShopInfoAction).toHaveBeenCalledWith(
        expect.objectContaining({ faq: [{ question: "Dua?", answer: "2" }] })
      )
    );
  });

  it("shows the API error", async () => {
    actions.updateShopInfoAction.mockResolvedValue(fail("Gagal menyimpan"));
    renderShop(<InfoSection />);
    const r = await card();
    await userEvent.type(within(r).getByLabelText("Cerita toko"), "!");
    await save(r);
    expect(await screen.findByText("Gagal menyimpan")).toBeInTheDocument();
  });

  it("is locked on Mulai: notice, disabled fields, no save", async () => {
    getShopPlanAction.mockResolvedValue(SHOP_PLAN);
    actions.getShopInfoAction.mockResolvedValue({ info: EMPTY, locked: true });
    renderShop(<InfoSection />);
    const r = await card();
    expect(
      await within(r).findByText(/Info toko, FAQ & Dibaca AI tidak termasuk paket Omza Mulai/)
    ).toBeInTheDocument();
    expect(within(r).getByRole("link", { name: "Lihat paket" })).toHaveAttribute(
      "href",
      "/pengaturan/paket"
    );
    expect(within(r).getByLabelText("Cerita toko")).toBeDisabled();
    expect(within(r).getByRole("switch", { name: "Terima retur" })).toBeDisabled();
    expect(within(r).getByRole("button", { name: "Tambah pertanyaan" })).toBeDisabled();
    expect(within(r).getByRole("button", { name: "Simpan" })).toBeDisabled();
  });

  it("falls back to the generic lock copy while the plan is unknown", async () => {
    getShopPlanAction.mockReturnValue(new Promise(() => {}));
    actions.getShopInfoAction.mockResolvedValue({ info: EMPTY, locked: true });
    renderShop(<InfoSection />);
    expect(await screen.findByText("Tidak termasuk paket Anda.")).toBeInTheDocument();
  });
});

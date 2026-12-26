import { PLAN_FEATURES } from "@mono/commerce";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CHANGES, MULAI, PLAN_VIEWS, TUMBUH } from "@/test-utils/fixtures/platform-plans";
import { waitForModalClosed } from "@/test-utils/modal";
import { fail, ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

const actions = {
  getPlanAction: vi.fn(),
  listPlanChangesAction: vi.fn(),
  updatePlanAction: vi.fn(),
};
vi.mock("../../actions/platform-plans.actions", () => actions);
const listPlansAction = vi.fn();
vi.mock("@/features/platform-shops/actions/platform-shops.actions", () => ({ listPlansAction }));

const { PlanDetailPage } = await import("../plan-detail-page");

const user = () => userEvent.setup({ pointerEventsCheck: 0 });
const field = (name: string | RegExp) => screen.findByRole("textbox", { name });
const toggle = (name: string) => screen.getByRole("switch", { name });
const review = () => screen.getByRole("button", { name: "Tinjau perubahan" });

async function type(name: string, value: string) {
  const input = await field(name);
  await user().clear(input);
  if (value) await user().type(input, value);
}

async function openReview() {
  await waitFor(() => expect(review()).toBeEnabled());
  await user().click(review());
  return within(await screen.findByRole("dialog"));
}

beforeEach(() => {
  vi.clearAllMocks();
  actions.getPlanAction.mockResolvedValue(MULAI);
  actions.listPlanChangesAction.mockResolvedValue(CHANGES);
  listPlansAction.mockResolvedValue(PLAN_VIEWS);
});

describe("PlanDetailPage — form", () => {
  it("has the three parts, a switch per feature and no marketplace channels", async () => {
    renderShop(<PlanDetailPage code="mulai" />);
    expect(await screen.findByRole("region", { name: "Harga" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Batas dan fitur" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Riwayat" })).toBeInTheDocument();
    for (const f of PLAN_FEATURES) expect(toggle(f.label)).toBeInTheDocument();
    expect(screen.queryByText(/marketplace/i)).not.toBeInTheDocument();
    expect(screen.getByText(/belum tampil di situs/)).toBeInTheDocument();
    expect(screen.getByText(/harga tahunan disebut di proposal/)).toBeInTheDocument();
    expect(review()).toBeDisabled();
  });

  it("suggests ten months for the yearly price with the equivalent and saving", async () => {
    renderShop(<PlanDetailPage code="mulai" />);
    await type("Harga bulanan", "549000");
    expect(screen.getByText(/Saran: Rp 5.490.000/)).toBeInTheDocument();
    expect(screen.getByText(/± Rp 457.500\/bulan/)).toBeInTheDocument();
    expect(screen.getByText(/Hemat Rp 1.098.000/)).toBeInTheDocument();
    await user().click(screen.getByRole("button", { name: "Pakai Rp 5.490.000" }));
    expect(screen.getByRole("textbox", { name: "Harga tahunan" })).toHaveValue("5.490.000");
    expect(screen.queryByRole("button", { name: /^Pakai Rp/ })).not.toBeInTheDocument();
  });

  it("chooses no limit with a switch instead of a number", async () => {
    renderShop(<PlanDetailPage code="mulai" />);
    const input = await field("Batas produk");
    await user().click(toggle("Produk tanpa batas"));
    expect(input).toBeDisabled();
    const dialog = await openReview();
    expect(dialog.getByText("Tanpa batas")).toBeInTheDocument();
  });
});

describe("PlanDetailPage — review", () => {
  it("lists only what changed, says who is affected, and sends only that", async () => {
    actions.updatePlanAction.mockResolvedValue(ok({ ...MULAI, monthly_price: 200000 }));
    renderShop(<PlanDetailPage code="mulai" />);
    await type("Harga bulanan", "200000");
    await type("Batas produk", "50");
    await type("Fee mall (%)", "2,5");
    const dialog = await openReview();
    expect(dialog.getByText("Rp 179.000")).toBeInTheDocument();
    expect(dialog.getByText("Rp 200.000")).toBeInTheDocument();
    expect(dialog.getByText("Hanya langganan baru")).toBeInTheDocument();
    expect(dialog.getByText("Berlaku untuk 3 toko")).toBeInTheDocument();
    expect(dialog.getByText(/fee mall sendiri tetap/)).toBeInTheDocument();
    expect(dialog.getByText(/sudah ada tetap/)).toBeInTheDocument();
    expect(dialog.queryByText("Biaya setup")).not.toBeInTheDocument();
    await user().click(dialog.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.updatePlanAction).toHaveBeenCalledWith("mulai", {
        monthly_price: 200000,
        mall_fee_bps: 250,
        limits: { max_products: 50 },
        expected_updated_at: MULAI.updated_at,
      })
    );
    await waitForModalClosed();
    expect(await screen.findByText("Paket disimpan")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Harga bulanan", hidden: true })).toHaveValue(
      "200.000"
    );
  });

  it("says nothing about shops for a price-only change", async () => {
    renderShop(<PlanDetailPage code="mulai" />);
    await type("Harga bulanan", "200000");
    const dialog = await openReview();
    expect(dialog.queryByText(/Berlaku untuk/)).not.toBeInTheDocument();
    expect(dialog.queryByText(/sudah ada tetap/)).not.toBeInTheDocument();
    expect(dialog.queryByText(/hilang dari situs/)).not.toBeInTheDocument();
  });

  it("names the plan that loses the badge", async () => {
    renderShop(<PlanDetailPage code="mulai" />);
    await field("Harga bulanan");
    await user().click(toggle("Direkomendasikan"));
    const dialog = await openReview();
    expect(dialog.getByText(/pindah dari Omza Tumbuh/)).toBeInTheDocument();
  });

  it("says shops keep a plan taken off sale, which loses its badge", async () => {
    actions.getPlanAction.mockResolvedValue(TUMBUH);
    renderShop(<PlanDetailPage code="tumbuh" />);
    await field("Harga bulanan");
    await user().click(toggle("Dijual"));
    expect(toggle("Direkomendasikan")).toBeDisabled();
    const dialog = await openReview();
    expect(dialog.getByText(/tetap memakai paket ini/)).toBeInTheDocument();
    expect(dialog.getByText(/hilang dari situs dalam sekitar satu jam/)).toBeInTheDocument();
    expect(dialog.getByText("Direkomendasikan")).toBeInTheDocument();
  });

  it("shows the API's refusal in the dialog", async () => {
    actions.updatePlanAction.mockResolvedValue(fail("Minimal satu paket harus tetap dijual"));
    renderShop(<PlanDetailPage code="mulai" />);
    await field("Harga bulanan");
    await user().click(toggle("Dijual"));
    const dialog = await openReview();
    await user().click(dialog.getByRole("button", { name: "Simpan" }));
    expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Minimal satu paket harus tetap dijual"
    );
    expect(dialog.queryByRole("button", { name: "Muat ulang" })).not.toBeInTheDocument();
  });

  it("keeps what was typed on a 409 and reloads under it", async () => {
    actions.updatePlanAction.mockResolvedValueOnce(
      fail("Paket ini baru diubah orang lain. Muat ulang dulu.", 409)
    );
    renderShop(<PlanDetailPage code="mulai" />);
    await type("Harga bulanan", "200000");
    let dialog = await openReview();
    await user().click(dialog.getByRole("button", { name: "Simpan" }));
    expect(await dialog.findByRole("alert")).toHaveTextContent("baru diubah orang lain");
    expect(dialog.getByRole("button", { name: "Simpan" })).toBeDisabled();
    const newer = { ...MULAI, setup_price: 1200000, updated_at: "2026-12-26T09:00:00.000Z" };
    actions.getPlanAction.mockResolvedValue(newer);
    actions.updatePlanAction.mockResolvedValue(ok({ ...newer, monthly_price: 200000 }));
    await user().click(dialog.getByRole("button", { name: "Muat ulang" }));
    await waitForModalClosed();
    expect(screen.getByRole("textbox", { name: "Harga bulanan", hidden: true })).toHaveValue(
      "200.000"
    );
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "Biaya setup", hidden: true })).toHaveValue(
        "1.200.000"
      )
    );
    await user().click(screen.getByRole("button", { name: "Tinjau perubahan", hidden: true }));
    dialog = within(await screen.findByRole("dialog"));
    expect(dialog.queryByRole("alert")).not.toBeInTheDocument();
    await user().click(dialog.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.updatePlanAction).toHaveBeenLastCalledWith("mulai", {
        monthly_price: 200000,
        expected_updated_at: newer.updated_at,
      })
    );
  });
});

describe("PlanDetailPage — saving and reloading", () => {
  const newer = { ...MULAI, updated_at: "2026-12-26T09:00:00.000Z" };
  const save = (dialog: ReturnType<typeof within>) =>
    dialog.getByRole("button", { name: "Simpan" });
  const hidden = (role: string, name: string) => screen.getByRole(role, { name, hidden: true });

  it("cannot be closed while saving, and a double click saves once", async () => {
    let finish: (value: unknown) => void = () => {};
    actions.updatePlanAction.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    renderShop(<PlanDetailPage code="mulai" />);
    await type("Harga bulanan", "200000");
    const dialog = await openReview();
    await user().dblClick(save(dialog));
    await user().click(dialog.getByRole("button", { name: /close|tutup/i }));
    expect(screen.getByRole("dialog")).toHaveAttribute("data-state", "open");
    expect(actions.updatePlanAction).toHaveBeenCalledTimes(1);
    finish(ok({ ...newer, monthly_price: 200000 }));
    await waitForModalClosed();
    expect(await screen.findByText("Paket disimpan")).toBeInTheDocument();
  });

  it("shows a network failure and lets the save be tried again", async () => {
    actions.updatePlanAction.mockRejectedValueOnce(new Error("Failed to fetch"));
    actions.updatePlanAction.mockResolvedValue(ok({ ...newer, monthly_price: 200000 }));
    renderShop(<PlanDetailPage code="mulai" />);
    await type("Harga bulanan", "200000");
    const dialog = await openReview();
    await user().click(save(dialog));
    expect(await dialog.findByRole("alert")).toBeInTheDocument();
    await user().click(save(dialog));
    await waitForModalClosed();
    expect(actions.updatePlanAction).toHaveBeenCalledTimes(2);
  });

  it("keeps a limit's number with its switch on Muat ulang", async () => {
    actions.updatePlanAction.mockResolvedValue(fail("x", 409));
    renderShop(<PlanDetailPage code="mulai" />);
    await type("Batas produk", "50");
    const dialog = await openReview();
    await user().click(save(dialog));
    actions.getPlanAction.mockResolvedValue({
      ...newer,
      limits: { ...MULAI.limits, max_products: null },
    });
    await user().click(await dialog.findByRole("button", { name: "Muat ulang" }));
    await waitForModalClosed();
    expect(hidden("switch", "Produk tanpa batas")).not.toBeChecked();
    expect(hidden("textbox", "Batas produk")).toHaveValue("50");
  });

  it("keeps the dialog open when the reload fails", async () => {
    actions.updatePlanAction.mockResolvedValue(fail("x", 409));
    renderShop(<PlanDetailPage code="mulai" />);
    await type("Harga bulanan", "200000");
    const dialog = await openReview();
    await user().click(save(dialog));
    const reload = await dialog.findByRole("button", { name: "Muat ulang" });
    actions.getPlanAction.mockRejectedValue(new Error("offline"));
    await user().click(reload);
    expect(await dialog.findByText("Gagal memuat ulang. Coba lagi.")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toHaveAttribute("data-state", "open");
    actions.getPlanAction.mockResolvedValue(newer);
    await user().click(reload);
    await waitForModalClosed();
  });

  it("counts the shops as they are when the summary opens", async () => {
    renderShop(<PlanDetailPage code="mulai" />);
    await type("Batas produk", "50");
    actions.getPlanAction.mockResolvedValue({ ...MULAI, shop_count: 7 });
    const dialog = await openReview();
    expect(await dialog.findByText("Berlaku untuk 7 toko")).toBeInTheDocument();
  });

  const UNSUBSCRIBED = /Toko tanpa langganan mengikuti/;

  it.each([
    ["a limit", () => type("Batas produk", "50")],
    ["a feature", () => user().click(toggle("Voucher"))],
    ["the monthly price", () => type("Harga bulanan", "200000")],
    ["the sale status", () => user().click(toggle("Dijual"))],
  ])("mentions shops without a subscription when %s changes", async (_what, change) => {
    renderShop(<PlanDetailPage code="mulai" />);
    await field("Harga bulanan");
    await change();
    const dialog = await openReview();
    expect(dialog.getByText(UNSUBSCRIBED)).toBeInTheDocument();
  });

  it("leaves them out for a setup or fee change", async () => {
    renderShop(<PlanDetailPage code="mulai" />);
    await type("Biaya setup", "900000");
    await type("Fee mall (%)", "2");
    const dialog = await openReview();
    expect(dialog.queryByText(UNSUBSCRIBED)).not.toBeInTheDocument();
  });
});

describe("PlanDetailPage — newer plan in the background", () => {
  const newer = { ...MULAI, setup_price: 1200000, updated_at: "2026-12-26T09:00:00.000Z" };
  const setup = () => screen.getByRole("textbox", { name: "Biaya setup" });
  const refetched = async () => {
    const view = renderShop(<PlanDetailPage code="mulai" />);
    await field("Harga bulanan");
    return async () => {
      actions.getPlanAction.mockResolvedValue(newer);
      await view.qc.invalidateQueries();
    };
  };

  it("fills an untouched form", async () => {
    const refetch = await refetched();
    await refetch();
    await waitFor(() => expect(setup()).toHaveValue("1.200.000"));
  });

  it("leaves an edited form and its baseline, so the save is refused", async () => {
    actions.updatePlanAction.mockResolvedValue(fail("x", 409));
    const refetch = await refetched();
    await type("Harga bulanan", "200000");
    await refetch();
    const dialog = await openReview();
    expect(screen.getByRole("textbox", { name: "Biaya setup", hidden: true })).toHaveValue(
      "1.000.000"
    );
    await user().click(dialog.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.updatePlanAction).toHaveBeenCalledWith("mulai", {
        monthly_price: 200000,
        expected_updated_at: MULAI.updated_at,
      })
    );
  });
});

describe("PlanDetailPage — history and states", () => {
  it("shows time, actor and readable values, and survives unknown keys", async () => {
    renderShop(<PlanDetailPage code="mulai" />);
    const history = within(await screen.findByRole("region", { name: "Riwayat" }));
    expect(await history.findByText("Operator Dua")).toBeInTheDocument();
    expect(history.getByText("26 Des 2026, 12.00 WIB")).toBeInTheDocument();
    expect(history.getByText("Tanpa batas")).toBeInTheDocument();
    expect(history.getByText("Rp 179.000")).toBeInTheDocument();
    expect(history.getByText("Operator Satu")).toBeInTheDocument();
    expect(history.getByText("Perubahan lain")).toBeInTheDocument();
    expect(history.queryByText(/monthly_price|brand_new|\{/)).not.toBeInTheDocument();
  });

  it("says when there is no history", async () => {
    actions.listPlanChangesAction.mockResolvedValue([]);
    renderShop(<PlanDetailPage code="mulai" />);
    expect(await screen.findByText("Belum ada perubahan")).toBeInTheDocument();
  });

  it("says when the plan is unknown", async () => {
    actions.getPlanAction.mockResolvedValue(null);
    renderShop(<PlanDetailPage code="nope" />);
    expect(await screen.findByText("Paket tidak ditemukan")).toBeInTheDocument();
  });

  it("offers a retry when the plan or its history fails to load", async () => {
    actions.listPlanChangesAction.mockRejectedValueOnce(new Error("x"));
    actions.getPlanAction.mockRejectedValueOnce(new Error("x"));
    renderShop(<PlanDetailPage code="mulai" />);
    await user().click(await screen.findByRole("button", { name: "Coba lagi" }));
    await field("Harga bulanan");
    await user().click(await screen.findByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByText("Operator Dua")).toBeInTheDocument();
  });
});

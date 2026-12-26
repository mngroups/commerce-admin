import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  contractKeys,
  contractNestedKeys,
  contractNullableKeys,
  nullableKeys,
} from "@/test-utils/contract";
import { renderShop } from "@/test-utils/render-shop";

import { platformOverviewSchema } from "../schema";

const getPlatformOverviewAction = vi.fn();
vi.mock("../actions/platform-overview.actions", () => ({ getPlatformOverviewAction }));
const useIsMobile = vi.fn(() => false);
vi.mock("@mono/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mono/hooks")>()),
  useIsMobile: () => useIsMobile(),
}));

const { PlatformOverviewPage } = await import("../components/platform-overview-page");

const OVERVIEW = {
  total_shops: 1234,
  shops_by_plan: [
    { plan_code: "mulai", status: "active", count: 7 },
    { plan_code: "mulai", status: "trial", count: 3 },
    { plan_code: "multichannel", status: "active", count: 2 },
    { plan_code: "tumbuh", status: "past_due", count: 9 },
  ],
  new_shops_this_month: 5,
  trials_ending: [
    { id: "s1", name: "Toko Kopi", plan_code: "tumbuh", period_end: "2026-12-30T03:00:00.000Z" },
  ],
  overdue_invoices: { count: 4, total: 1_500_000 },
  shops_without_owner: [{ id: "s2", name: "Toko Teh" }],
};

const ALL = ["platform.shop:manage", "platform.billing:manage"];
const render = (permissions = ALL) => renderShop(<PlatformOverviewPage />, { permissions });
const tile = (id: string) => screen.findByTestId(`tile-${id}`);
const section = (name: string) => within(screen.getByRole("region", { name }));
const TRIALS = "Trial berakhir 7 hari lagi";
const OWNERLESS = "Toko tanpa pemilik";

describe("platform overview", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useIsMobile.mockReturnValue(false);
    getPlatformOverviewAction.mockResolvedValue(OVERVIEW);
  });

  it("mirrors GET /v1/platform/overview", () => {
    const path = "/v1/platform/overview";
    const shape = platformOverviewSchema.shape;
    expect(Object.keys(shape).sort()).toEqual(contractKeys(path, "get"));
    expect(nullableKeys(platformOverviewSchema)).toEqual(contractNullableKeys(path, "get"));
    expect(Object.keys(shape.shops_by_plan.element.shape).sort()).toEqual(
      contractNestedKeys(path, "get", ["shops_by_plan", "[]"])
    );
    expect(Object.keys(shape.trials_ending.element.shape).sort()).toEqual(
      contractNestedKeys(path, "get", ["trials_ending", "[]"])
    );
    expect(Object.keys(shape.overdue_invoices.shape).sort()).toEqual(
      contractNestedKeys(path, "get", ["overdue_invoices"])
    );
    expect(Object.keys(shape.shops_without_owner.unwrap().element.shape).sort()).toEqual(
      contractNestedKeys(path, "get", ["shops_without_owner", "[]"])
    );
  });

  it("shows the numbers, each tile linking to its page", async () => {
    render();
    expect(screen.getByRole("heading", { name: "Dashboard Platform" })).toBeInTheDocument();
    expect(screen.getByText("Ringkasan semua toko")).toBeInTheDocument();
    expect(await tile("total_shops")).toHaveTextContent("Total toko1.234");
    expect(await tile("new_shops")).toHaveTextContent("Toko baru bulan ini5");
    const overdue = await tile("overdue");
    expect(overdue).toHaveTextContent("Tagihan tertunggak4");
    expect(overdue).toHaveTextContent(/Rp\s?1\.500\.000/);
    expect(within(overdue).getByRole("link")).toHaveAttribute("href", "/platform/tagihan");
    for (const id of ["total_shops", "new_shops", "plans"]) {
      expect(within(await tile(id)).getByRole("link")).toHaveAttribute("href", "/platform/toko");
    }
  });

  it("breaks the shops down by plan into active and trial", async () => {
    render();
    const rows = within(await tile("plans")).getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual([
      "Mulai7 aktif · 3 trial",
      "Tumbuh0 aktif · 0 trial",
      "Multi-channel2 aktif · 0 trial",
    ]);
  });

  it("adds the shops being prepared only to the plans that have some", async () => {
    getPlatformOverviewAction.mockResolvedValue({
      ...OVERVIEW,
      shops_by_plan: [
        ...OVERVIEW.shops_by_plan,
        { plan_code: "tumbuh", status: "setup", count: 4 },
      ],
    });
    render();
    const rows = within(await tile("plans")).getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual([
      "Mulai7 aktif · 3 trial",
      "Tumbuh0 aktif · 0 trial · 4 penyiapan",
      "Multi-channel2 aktif · 0 trial",
    ]);
  });

  it("does not link the overdue tile without the billing permission", async () => {
    render(["platform.shop:manage"]);
    expect(within(await tile("overdue")).queryByRole("link")).not.toBeInTheDocument();
  });

  it("lists the ending trials and the ownerless shops with a way into each", async () => {
    render();
    await tile("total_shops");
    const trials = section(TRIALS);
    expect(trials.getByText("Toko Kopi")).toBeInTheDocument();
    expect(trials.getByText("Tumbuh")).toBeInTheDocument();
    expect(trials.getByText("30 Des 2026")).toBeInTheDocument();
    expect(trials.getByRole("columnheader", { name: "Aksi" })).toBeInTheDocument();
    expect(trials.getByRole("link", { name: "Lihat detail Toko Kopi" })).toHaveAttribute(
      "href",
      "/platform/toko/s1"
    );
    expect(section(OWNERLESS).getByRole("link", { name: "Lihat detail Toko Teh" })).toHaveAttribute(
      "href",
      "/platform/toko/s2"
    );
  });

  it("shows cards on mobile", async () => {
    useIsMobile.mockReturnValue(true);
    render();
    await tile("total_shops");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    const trials = section(TRIALS);
    expect(trials.getByText("Tumbuh · berakhir 30 Des 2026")).toBeInTheDocument();
    expect(trials.getByRole("link", { name: "Lihat detail Toko Kopi" })).toBeInTheDocument();
    expect(
      section(OWNERLESS).getByRole("link", { name: "Lihat detail Toko Teh" })
    ).toBeInTheDocument();
  });

  it("says so when both lists are empty", async () => {
    getPlatformOverviewAction.mockResolvedValue({
      ...OVERVIEW,
      trials_ending: [],
      shops_without_owner: [],
    });
    render();
    await tile("total_shops");
    expect(section(TRIALS).getByText("Tidak ada trial yang berakhir")).toBeInTheDocument();
    expect(section(OWNERLESS).getByText("Semua toko sudah punya pemilik")).toBeInTheDocument();
  });

  it("says the owner data could not be loaded when it is null", async () => {
    getPlatformOverviewAction.mockResolvedValue({ ...OVERVIEW, shops_without_owner: null });
    render();
    await tile("total_shops");
    expect(section(OWNERLESS).getByText("Data pemilik tidak bisa dimuat")).toBeInTheDocument();
    expect(section(OWNERLESS).queryByRole("link")).not.toBeInTheDocument();
  });

  it("offers a retry when loading fails", async () => {
    getPlatformOverviewAction.mockRejectedValueOnce(new Error("down"));
    render();
    expect(await screen.findByText("Gagal memuat ringkasan")).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(await tile("total_shops")).toBeInTheDocument();
  });
});

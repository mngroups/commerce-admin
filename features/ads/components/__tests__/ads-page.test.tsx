import { PermissionsProvider } from "@mono/auth/react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { lockText } from "@/features/plan/lock";
import type { ShopPlan } from "@/features/plan/schema";
import { ADS_REPORT, ADS_REPORT_WITH_COST } from "@/test-utils/fixtures/ads";
import { OPEN_PLAN, SHOP_PLAN } from "@/test-utils/fixtures/plan";
import { AD_URL_TEMPLATE } from "../../constants";
import type { AdsReport } from "../../schema";

let state: { data?: AdsReport; isLoading: boolean; isError: boolean };
const refetch = vi.fn();
const useAdsReport = vi.fn((_range: number, _enabled: boolean) => ({ ...state, refetch }));
vi.mock("../../hooks/use-ads-report", () => ({ useAdsReport }));
let metaStatus: { data?: { available: boolean } | null };
vi.mock("../../hooks/use-meta-status", () => ({ useMetaStatus: () => metaStatus }));
vi.mock("../meta-connect-card", () => ({
  MetaConnectCard: () => <div data-testid="meta-card" />,
}));
vi.mock("@/features/shop/hooks/use-shop-settings", () => ({
  useShopTimezone: () => "Asia/Makassar",
}));
let plan: { data?: ShopPlan; isLoading: boolean };
vi.mock("@/features/plan/hooks/use-shop-plan", () => ({ useShopPlan: () => plan }));
const toastSuccess = vi.fn();
const toastError = vi.fn();
vi.mock("@/lib/toast", () => ({
  toast: { success: (m: string) => toastSuccess(m), error: (m: string) => toastError(m) },
}));

const { AdsPage } = await import("../ads-page");

function renderPage(permissions: string[] = ["shop.order:view"]) {
  return render(
    <PermissionsProvider permissions={permissions} routes={{}}>
      <AdsPage />
    </PermissionsProvider>
  );
}

describe("AdsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    plan = { data: OPEN_PLAN, isLoading: false };
    state = { data: ADS_REPORT, isLoading: false, isError: false };
    metaStatus = { data: { available: false } };
  });

  it("shows the title, the campaigns and their formatted omzet", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: "Iklan" })).toBeInTheDocument();
    expect(screen.getByText("Penjualan dari setiap kampanye dan iklan Anda")).toBeInTheDocument();
    for (const name of ["Kampanye / Iklan", "Kunjungan", "Keranjang", "Dibayar", "Omzet", "Aksi"]) {
      expect(screen.getByRole("columnheader", { name })).toBeInTheDocument();
    }
    const [campaign, unnamed] = screen.getAllByTestId("campaign-row");
    expect(within(campaign).getByText("Promo Desember")).toBeInTheDocument();
    expect(within(campaign).getByText(/1\.500\.000/)).toBeInTheDocument();
    expect(within(unnamed).getByText("Kampanye tanpa nama")).toBeInTheDocument();
    expect(useAdsReport).toHaveBeenLastCalledWith(30, true);
  });

  it("pins the name column so it stays visible while the table scrolls", () => {
    renderPage();
    const header = screen.getByRole("columnheader", { name: "Kampanye / Iklan" });
    expect(header).toHaveClass("sticky", "left-0", "bg-card");
    expect(screen.getByRole("columnheader", { name: "Kunjungan" })).not.toHaveClass("sticky");
    const [campaign] = screen.getAllByTestId("campaign-row");
    expect(campaign.querySelector("td")).toHaveClass("sticky", "left-0", "bg-card");
    fireEvent.click(screen.getByRole("button", { name: "Tampilkan iklan Promo Desember" }));
    const [ad] = screen.getAllByTestId("ad-row");
    expect(ad.querySelector("td")).toHaveClass("sticky", "left-0");
  });

  it("expands a campaign to its ads and collapses it again", () => {
    renderPage();
    expect(screen.queryByText("Video Kaos")).not.toBeInTheDocument();
    const toggle = screen.getByRole("button", { name: "Tampilkan iklan Promo Desember" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    const ads = screen.getAllByTestId("ad-row");
    expect(within(ads[0]).getByText("Video Kaos")).toBeInTheDocument();
    expect(within(ads[0]).getByText(/1\.200\.000/)).toBeInTheDocument();
    expect(within(ads[1]).getByText("Iklan tanpa nama")).toBeInTheDocument();
    fireEvent.click(toggle);
    expect(screen.queryByText("Video Kaos")).not.toBeInTheDocument();
  });

  it("opens Ads Manager in a new tab, only where a link exists", () => {
    renderPage();
    const links = screen.getAllByRole("link", { name: /Buka di Ads Manager/ });
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", ADS_REPORT.campaigns[0].ads_manager_url);
    expect(links[0]).toHaveAttribute("target", "_blank");
    expect(links[0]).toHaveAttribute("rel", "noopener noreferrer");
    fireEvent.click(screen.getByRole("button", { name: "Tampilkan iklan Promo Desember" }));
    expect(screen.getAllByRole("link", { name: /Buka di Ads Manager/ })).toHaveLength(2);
  });

  it("notes that cost is coming and since when data is recorded, in the shop's zone", () => {
    renderPage();
    expect(
      screen.getByText("Biaya & ROAS: segera, setelah akun Meta bisa dihubungkan.")
    ).toBeInTheDocument();
    // 2026-12-10T20:00Z is already the 11th in Jakarta.
    expect(screen.getByText("Data sejak 11 Desember 2026")).toBeInTheDocument();
  });

  it("hides Biaya and ROAS while the report has no cost", () => {
    renderPage();
    expect(screen.queryByRole("columnheader", { name: "Biaya" })).not.toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "ROAS" })).not.toBeInTheDocument();
  });

  it("shows the Meta card, but not when the plan locks the report", () => {
    const { unmount } = renderPage();
    expect(screen.getByTestId("meta-card")).toBeInTheDocument();
    unmount();
    plan = { data: SHOP_PLAN, isLoading: false };
    renderPage();
    expect(screen.queryByTestId("meta-card")).not.toBeInTheDocument();
  });

  describe("with cost", () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date("2026-12-24T05:00:00Z"));
      state = { data: ADS_REPORT_WITH_COST, isLoading: false, isError: false };
      metaStatus = { data: { available: true } };
    });
    afterEach(() => vi.useRealTimers());

    it("adds right-aligned Biaya and ROAS before Aksi, with 2 decimals and a dash for null", () => {
      renderPage();
      const heads = screen.getAllByRole("columnheader").map((h) => h.textContent);
      expect(heads.slice(-3)).toEqual(["Biaya", "ROAS", "Aksi"]);
      expect(screen.getByRole("columnheader", { name: "ROAS" })).toHaveClass("text-right");
      const [campaign, none] = screen.getAllByTestId("campaign-row");
      expect(within(campaign).getByText("Rp 500.000")).toBeInTheDocument();
      expect(within(campaign).getByText("3,00")).toHaveClass("text-right", "tabular-nums");
      expect(within(none).getByText("–")).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Tampilkan iklan Promo Desember" }));
      const [ad] = screen.getAllByTestId("ad-row");
      expect(within(ad).getByText("Rp 400.000")).toBeInTheDocument();
    });

    it("keeps the name column sticky", () => {
      renderPage();
      expect(screen.getByRole("columnheader", { name: "Kampanye / Iklan" })).toHaveClass(
        "sticky",
        "left-0"
      );
    });

    it("notes where cost starts when the range reaches before it", () => {
      renderPage();
      expect(screen.getByText("Biaya tersedia sejak 15 Desember 2026")).toBeInTheDocument();
      expect(screen.queryByText(/segera/)).not.toBeInTheDocument();
    });

    it("has no coverage note when the range starts after spend_since", () => {
      state = {
        data: {
          ...ADS_REPORT_WITH_COST,
          cost: { ...ADS_REPORT_WITH_COST.cost!, spend_since: "2026-11-01" },
        },
        isLoading: false,
        isError: false,
      };
      renderPage();
      expect(screen.queryByText(/Biaya tersedia sejak/)).not.toBeInTheDocument();
    });
  });

  it("omits 'Data sejak' before any ad order", () => {
    state = { data: { ...ADS_REPORT, tracking_since: null }, isLoading: false, isError: false };
    renderPage();
    expect(screen.queryByText(/Data sejak/)).not.toBeInTheDocument();
  });

  it("asks for the range picked", () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: /7 hari/ }));
    expect(useAdsReport).toHaveBeenLastCalledWith(7, true);
    expect(screen.getByRole("button", { name: /90 hari/ })).toBeEnabled();
  });

  it("shows the empty state and copies the template", async () => {
    state = { data: { ...ADS_REPORT, campaigns: [] }, isLoading: false, isError: false };
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    renderPage();
    expect(screen.getByText("Belum ada data iklan")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Tempel URL parameters ini di setiap iklan Meta (Ads Manager → iklan → Tracking → URL parameters)."
      )
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Salin template" }));
    expect(writeText).toHaveBeenCalledWith(AD_URL_TEMPLATE);
    await waitFor(() => expect(toastSuccess).toHaveBeenCalledWith("Template disalin"));
  });

  it("tells when the template could not be copied", async () => {
    state = { data: { ...ADS_REPORT, campaigns: [] }, isLoading: false, isError: false };
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
    });
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Salin template" }));
    await waitFor(() => expect(toastError).toHaveBeenCalledWith("Gagal menyalin template"));
  });

  it("locks the report on a plan without ads_report and never asks the API", () => {
    plan = { data: SHOP_PLAN, isLoading: false };
    renderPage();
    const text = lockText("ads_report", SHOP_PLAN);
    expect(text).toMatch(/Laporan iklan tidak termasuk paket/);
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(useAdsReport).toHaveBeenLastCalledWith(30, false);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("waits for the plan before asking the API", () => {
    plan = { data: undefined, isLoading: true };
    state = { data: undefined, isLoading: true, isError: false };
    renderPage();
    expect(useAdsReport).toHaveBeenLastCalledWith(30, false);
    expect(screen.getByTestId("ads-skeleton")).toBeInTheDocument();
  });

  it("shows a skeleton while the report loads", () => {
    state = { data: undefined, isLoading: true, isError: false };
    renderPage();
    expect(screen.getByTestId("ads-skeleton")).toBeInTheDocument();
  });

  it("offers a retry when the report fails", () => {
    state = { data: undefined, isLoading: false, isError: true };
    renderPage();
    expect(screen.getByText("Gagal memuat laporan iklan")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(refetch).toHaveBeenCalled();
  });

  it("is for staff who manage orders", () => {
    renderPage(["shop.product:manage"]);
    expect(
      screen.getByText("Laporan iklan hanya untuk staf yang mengelola pesanan")
    ).toBeInTheDocument();
    expect(useAdsReport).toHaveBeenLastCalledWith(30, false);
  });
});

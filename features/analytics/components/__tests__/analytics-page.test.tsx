import { PermissionsProvider } from "@mono/auth/react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ShopPlan } from "@/features/plan/schema";
import { ANALYTICS, BASIC } from "@/test-utils/fixtures/analytics";
import { SHOP_PLAN } from "@/test-utils/fixtures/plan";

import type { Analytics, AnalyticsRange } from "../../schema";

let state: { data?: Analytics; isLoading: boolean; isError: boolean };
const refetch = vi.fn();
const useAnalytics = vi.fn((_range: AnalyticsRange, _enabled: boolean) => ({ ...state, refetch }));
vi.mock("../../hooks/use-analytics", () => ({ useAnalytics }));
vi.mock("@/features/shop/hooks/use-shop-settings", () => ({
  useShopTimezone: () => "Asia/Makassar",
}));
let plan: ShopPlan | undefined = SHOP_PLAN;
vi.mock("@/features/plan/hooks/use-shop-plan", () => ({ useShopPlan: () => ({ data: plan }) }));
let mobile = false;
vi.mock("@mono/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mono/hooks")>()),
  useIsMobile: () => mobile,
}));
const toastError = vi.fn();
vi.mock("@/lib/toast", () => ({ toast: { error: (m: string) => toastError(m) } }));

const { AnalyticsPage } = await import("../analytics-page");

beforeEach(() => {
  plan = SHOP_PLAN;
});

function renderPage(permissions: string[] = ["shop.order:view"]) {
  return render(
    <PermissionsProvider permissions={permissions} routes={{}}>
      <AnalyticsPage />
    </PermissionsProvider>
  );
}

const tile = (name: string) => within(screen.getByTestId(`tile-${name}`));
const rangeButton = (days: number) =>
  screen.getByRole("button", { name: new RegExp(`${days} hari`) });

const zeroTotals = (): Analytics["totals"] => {
  const zero = { value: 0, previous: 0 };
  return {
    visitors: zero,
    sessions: zero,
    page_views: zero,
    orders: zero,
    revenue: zero,
    conversion_rate: zero,
  };
};

describe("AnalyticsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mobile = false;
    state = { data: ANALYTICS, isLoading: false, isError: false };
  });

  it("notes when tracking began inside the range", () => {
    state = {
      data: { ...ANALYTICS, tracking_since: "2026-12-18" },
      isLoading: false,
      isError: false,
    };
    renderPage();
    expect(
      screen.getByText(
        "Kunjungan mulai dicatat sejak 18 Desember 2026. Angka konversi hanya menghitung pesanan sejak tanggal itu."
      )
    ).toBeInTheDocument();
  });

  it("says nothing about tracking when the whole range is tracked", () => {
    renderPage();
    expect(screen.queryByText(/mulai dicatat sejak/)).not.toBeInTheDocument();
  });

  it("stacks top products on mobile with a full-width detail button", () => {
    mobile = true;
    renderPage(["shop.order:view", "shop.product:manage"]);
    const products = within(screen.getByRole("region", { name: "Produk terpopuler" }));
    expect(products.queryByRole("table")).not.toBeInTheDocument();
    const item = within(products.getByRole("listitem"));
    expect(item.getByText("Kaos Polos")).toBeInTheDocument();
    expect(item.getByText("Dilihat 80 · Ke keranjang 12")).toBeInTheDocument();
    expect(item.getByRole("link", { name: "Lihat detail" })).toHaveClass("w-full");
  });

  it("shows each total with its change against the previous period", () => {
    renderPage();
    expect(tile("visitors").getByText("Pengunjung")).toBeInTheDocument();
    expect(tile("visitors").getByText("120")).toBeInTheDocument();
    expect(tile("visitors").getByText("+20%")).toHaveAttribute("data-direction", "up");
    expect(tile("page_views").getByText("−20%")).toHaveAttribute("data-direction", "down");
    // Nothing to compare with: neutral.
    expect(tile("sessions").getByText("Belum ada pembanding")).toBeInTheDocument();
    expect(tile("orders").getByText("Pesanan dibayar")).toBeInTheDocument();
    expect(tile("revenue").getByText(/1\.500\.000/)).toBeInTheDocument();
    expect(tile("conversion_rate").getByText("5%")).toBeInTheDocument();
    expect(tile("conversion_rate").getByText("+1 poin")).toBeInTheDocument();
  });

  it("shows the funnel with each step's share", () => {
    renderPage();
    const paid = within(screen.getByTestId("funnel-paid"));
    expect(paid.getByText("Dibayar")).toBeInTheDocument();
    expect(paid.getByText("(5%)")).toBeInTheDocument();
    expect(paid.getByText("50% dari langkah sebelumnya")).toBeInTheDocument();
    expect(within(screen.getByTestId("funnel-sessions")).getByText("(100%)")).toBeInTheDocument();
  });

  it("shows the daily chart and devices", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: "Per hari" })).toBeInTheDocument();
    expect(screen.getByText("7 hari terakhir (WIB)")).toBeInTheDocument();
    const devices = within(screen.getByRole("list", { name: "Pengunjung per perangkat" }));
    expect(devices.getByText("Ponsel")).toBeInTheDocument();
    expect(devices.getByText("(75%)")).toBeInTheDocument();
  });

  it("lists sources and top products on an advanced plan", () => {
    renderPage(["shop.order:view", "shop.product:manage"]);
    const sources = within(screen.getByRole("region", { name: "Sumber pengunjung" }));
    expect(sources.getByText("Instagram")).toBeInTheDocument();
    expect(sources.getByText("Langsung")).toBeInTheDocument();
    const products = within(screen.getByRole("region", { name: "Produk terpopuler" }));
    expect(products.getByText("Kaos Polos")).toBeInTheDocument();
    expect(products.getByRole("link", { name: "Lihat detail" })).toHaveAttribute(
      "href",
      "/produk/p1"
    );
    expect(screen.queryByText("Tersedia mulai paket Tumbuh")).not.toBeInTheDocument();
    expect(rangeButton(90)).toBeEnabled();
  });

  it("hides the product link from staff who cannot open products", () => {
    renderPage();
    const products = within(screen.getByRole("region", { name: "Produk terpopuler" }));
    expect(products.queryByRole("link", { name: "Lihat detail" })).not.toBeInTheDocument();
  });

  it("locks sources, products, CSV and 90 days without the Tumbuh plan", () => {
    state = { data: BASIC, isLoading: false, isError: false };
    renderPage();
    for (const name of ["Sumber pengunjung", "Produk terpopuler"]) {
      const card = within(screen.getByRole("region", { name }));
      expect(
        card.getByText(
          "Analisis lanjutan tidak termasuk paket Omza Mulai. Tersedia di paket Omza Tumbuh."
        )
      ).toBeInTheDocument();
      expect(card.getByRole("link", { name: "Lihat paket" })).toHaveAttribute(
        "href",
        "/pengaturan/paket"
      );
      expect(card.queryByRole("table")).not.toBeInTheDocument();
    }
    expect(rangeButton(90)).toBeDisabled();
    expect(within(rangeButton(90)).getByText("Tumbuh")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Unduh CSV" })).toBeDisabled();
  });

  it("switches the range", () => {
    renderPage();
    expect(useAnalytics).toHaveBeenLastCalledWith(30, true);
    expect(rangeButton(30)).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(rangeButton(7));
    expect(useAnalytics).toHaveBeenLastCalledWith(7, true);
    expect(rangeButton(7)).toHaveAttribute("aria-pressed", "true");
  });

  it("shows the empty state when every total is 0", () => {
    state = { data: { ...BASIC, totals: zeroTotals() }, isLoading: false, isError: false };
    renderPage();
    expect(
      screen.getByText("Belum ada kunjungan. Data muncul setelah toko dikunjungi.")
    ).toBeInTheDocument();
    expect(screen.queryByTestId("tile-visitors")).not.toBeInTheDocument();
    // The range stays changeable.
    expect(rangeButton(7)).toBeEnabled();
  });

  it("shows a skeleton while loading", () => {
    state = { isLoading: true, isError: false };
    renderPage();
    expect(screen.getByTestId("analytics-skeleton")).toBeInTheDocument();
    // Until the plan is known, 90 days stays locked.
    expect(rangeButton(90)).toBeDisabled();
  });

  it("offers a retry when loading fails", () => {
    state = { isLoading: false, isError: true };
    renderPage();
    expect(screen.getByText("Gagal memuat analisis")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(refetch).toHaveBeenCalled();
  });

  it("tells staff without order access and does not load", () => {
    renderPage(["shop.product:manage"]);
    expect(
      screen.getByText("Analisis toko hanya untuk staf yang mengelola pesanan")
    ).toBeInTheDocument();
    expect(useAnalytics).toHaveBeenLastCalledWith(30, false);
    expect(screen.queryByRole("button", { name: /hari/ })).not.toBeInTheDocument();
  });

  describe("Unduh CSV", () => {
    const fetchMock = vi.fn();
    beforeEach(() => {
      vi.stubGlobal("fetch", fetchMock);
      URL.createObjectURL = vi.fn(() => "blob:x");
      URL.revokeObjectURL = vi.fn();
    });
    afterEach(() => vi.unstubAllGlobals());

    it("downloads the chosen range through the admin route", async () => {
      fetchMock.mockResolvedValue(
        new Response("date\n", {
          headers: { "content-disposition": 'attachment; filename="analisis-30d.csv"' },
        })
      );
      renderPage();
      const link = screen.getByRole("link", { name: "Unduh CSV" });
      expect(link).toHaveAttribute("href", "/analisis/export?range=30");
      fireEvent.click(link);
      await waitFor(() =>
        expect(fetchMock).toHaveBeenCalledWith("/analisis/export?range=30", { cache: "no-store" })
      );
    });

    it("shows the API's refusal as a toast", async () => {
      fetchMock.mockResolvedValue(new Response("Tersedia mulai paket Tumbuh", { status: 403 }));
      renderPage();
      fireEvent.click(screen.getByRole("link", { name: "Unduh CSV" }));
      await waitFor(() => expect(toastError).toHaveBeenCalledWith("Tersedia mulai paket Tumbuh"));
    });
  });
});

describe("AnalyticsPage Dibaca AI", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mobile = false;
    state = { data: ANALYTICS, isLoading: false, isError: false };
  });

  it("shows the total, operators, page kinds, chart and the caption", () => {
    renderPage();
    const card = within(screen.getByRole("region", { name: "Dibaca AI" }));
    expect(card.getByTestId("ai-total")).toHaveTextContent("30");
    expect(card.getByText(/Dihitung dari user agent bot/)).toBeInTheDocument();
    const operators = within(card.getByRole("list", { name: "Dibaca per operator" }));
    expect(operators.getByText("OpenAI (ChatGPT)")).toBeInTheDocument();
    expect(operators.getByText("(66,7%)")).toBeInTheDocument();
    expect(operators.getByText("Perplexity")).toBeInTheDocument();
    const kinds = within(card.getByRole("list", { name: "Dibaca per jenis halaman" }));
    expect(kinds.getByText("Produk")).toBeInTheDocument();
    expect(kinds.getByText("Beranda")).toBeInTheDocument();
  });

  it("says so when no AI bot has read the shop yet", () => {
    state = {
      data: {
        ...ANALYTICS,
        ai_crawls: { locked: false, total: 0, by_operator: [], by_day: [], by_page_kind: [] },
      },
      isLoading: false,
      isError: false,
    };
    renderPage();
    const card = within(screen.getByRole("region", { name: "Dibaca AI" }));
    expect(card.getByText(/Belum ada bot AI yang membaca toko/)).toBeInTheDocument();
    expect(card.queryByRole("list")).not.toBeInTheDocument();
  });

  it("falls back to a neutral lock line while the plan loads", () => {
    plan = undefined;
    state = { data: BASIC, isLoading: false, isError: false };
    renderPage();
    const card = within(screen.getByRole("region", { name: "Dibaca AI" }));
    expect(card.getByText("Tidak termasuk paket Anda.")).toBeInTheDocument();
  });

  it("is locked on Mulai with the plan upsell and no numbers", () => {
    state = { data: BASIC, isLoading: false, isError: false };
    renderPage();
    const card = within(screen.getByRole("region", { name: "Dibaca AI" }));
    expect(
      card.getByText(
        "Info toko, FAQ & Dibaca AI tidak termasuk paket Omza Mulai. Tersedia di paket Omza Tumbuh."
      )
    ).toBeInTheDocument();
    expect(card.getByRole("link", { name: "Lihat paket" })).toHaveAttribute(
      "href",
      "/pengaturan/paket"
    );
    expect(card.queryByTestId("ai-total")).not.toBeInTheDocument();
  });

  it("labels the ai traffic source", () => {
    state = {
      data: {
        ...ANALYTICS,
        sources: [{ source: "ai", visitors: 5, sessions: 6 }],
      },
      isLoading: false,
      isError: false,
    };
    renderPage();
    const sources = within(screen.getByRole("region", { name: "Sumber pengunjung" }));
    expect(sources.getByText("AI (ChatGPT, Perplexity, dll.)")).toBeInTheDocument();
  });
});

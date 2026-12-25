import { PermissionsProvider } from "@mono/auth/react";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Dashboard } from "../../schema";

let state: { data?: Dashboard; isLoading: boolean; isError: boolean };
const refetch = vi.fn();
const useDashboard = vi.fn((_enabled: boolean) => ({ ...state, refetch }));
vi.mock("../../hooks/use-dashboard", () => ({ useDashboard }));
let timezone = "Asia/Makassar";
let shop: { name: string; timezone: string } | undefined;
vi.mock("@/features/shop/hooks/use-shop-settings", () => ({
  useShopTimezone: () => timezone,
  useShopSettings: () => ({ data: shop }),
}));

vi.mock("@/features/shop/components/refund-consent-notice", () => ({
  RefundConsentNotice: () => <p>refund consent notice</p>,
}));

const { DashboardPage } = await import("../dashboard-page");

const DAY_MS = 24 * 60 * 60 * 1000;
const days = Array.from({ length: 30 }, (_, i) => ({
  date: new Date(Date.UTC(2026, 10, 12) + i * DAY_MS).toISOString().slice(0, 10),
  amount: 0,
}));
const DATA: Dashboard = {
  orders_today: 4,
  awaiting_payment: 2,
  awaiting_confirmation: 1,
  ready_to_ship: 3,
  revenue_month: 2350000,
  revenue_prev_month: 2000000,
  orders_month: 1250,
  orders_prev_month: 1000,
  revenue_daily: [...days.slice(0, 29), { date: "2026-12-11", amount: 150000 }],
  revenue_by_channel: [
    { channel_type: "own_store", amount: 2000000 },
    { channel_type: "shopee", amount: 350000 },
  ],
  low_stock: [{ product_id: "p1", product_name: "Kaos Polos", sku: "KAOS-M", available: 2 }],
  recent_orders: [
    {
      id: "o1",
      number: "INV/261211/0001",
      status: "paid",
      total: 165000,
      buyer_name: "Budi",
      created_at: "2026-12-11T02:00:00Z",
    },
  ],
};

function renderPage(permissions: string[] = ["shop.order:view"]) {
  return render(
    <PermissionsProvider permissions={permissions} routes={{}}>
      <DashboardPage />
    </PermissionsProvider>
  );
}

const tile = (name: string) => within(screen.getByTestId(`tile-${name}`));

describe("DashboardPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state = { data: DATA, isLoading: false, isError: false };
    shop = { name: "Kopi Senja", timezone: "Asia/Jakarta" };
  });

  it("greets the shop by name, by its own clock", () => {
    vi.useFakeTimers({ now: new Date("2026-12-25T01:00:00Z") });
    try {
      renderPage();
      expect(
        screen.getByRole("heading", { name: "Selamat pagi, Kopi Senja!", level: 1 })
      ).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("greets without a name until the shop's settings load", () => {
    shop = undefined;
    renderPage();
    expect(screen.getByRole("heading", { name: "Selamat datang!" })).toBeInTheDocument();
  });

  it("puts what needs doing first, each linked to its list", () => {
    renderPage();
    const todo = within(screen.getByRole("region", { name: "Perlu diproses" }));
    expect(todo.getByRole("link", { name: /Menunggu pembayaran/ })).toHaveAttribute(
      "href",
      "/pesanan?status=pending_payment"
    );
    expect(todo.getByRole("link", { name: /Siap dikirim/ })).toHaveAttribute(
      "href",
      "/pesanan?status=paid"
    );
    expect(tile("awaiting_payment").getByText("2")).toBeInTheDocument();
    expect(tile("ready_to_ship").getByText("3")).toBeInTheDocument();
    expect(tile("low_stock").getByText("1")).toBeInTheDocument();
    // Low here includes sold out, so it opens the whole list, which puts both first.
    expect(todo.getByRole("link", { name: /Stok menipis/ })).toHaveAttribute("href", "/stok");
  });

  it("says all is done when nothing waits", () => {
    state.data = {
      ...DATA,
      awaiting_confirmation: 0,
      awaiting_payment: 0,
      ready_to_ship: 0,
      low_stock: [],
    };
    renderPage();
    expect(screen.getByText("Semua beres, tidak ada yang perlu diproses")).toBeInTheDocument();
  });

  it("compares this month with the same days of last month", () => {
    renderPage();
    expect(tile("revenue_month").getByText("Rp 2.350.000")).toBeInTheDocument();
    expect(tile("revenue_month").getByText("+17,5%")).toBeInTheDocument();
    expect(tile("orders_month").getByText("1.250")).toBeInTheDocument();
    expect(tile("orders_month").getByText("+25%")).toBeInTheDocument();
    expect(tile("orders_today").getByText("4")).toBeInTheDocument();
  });

  it("shows a fall in red and no comparison without last month's data", () => {
    state.data = { ...DATA, revenue_prev_month: 4700000, orders_prev_month: 0 };
    renderPage();
    expect(tile("revenue_month").getByText("−50%")).toBeInTheDocument();
    expect(tile("orders_month").getByText("Belum ada pembanding")).toBeInTheDocument();
  });

  it("charts 30 days of revenue with the period's total", () => {
    renderPage();
    const chart = within(screen.getByRole("region", { name: "Pendapatan 30 hari" }));
    expect(chart.getByText("Rp 150.000")).toBeInTheDocument();
    expect(chart.getByText("Penjualan bersih diskon, per hari (WITA)")).toBeInTheDocument();
  });

  it("names the shop's own zone on the chart and on order times", () => {
    timezone = "Asia/Jakarta";
    renderPage();
    const chart = within(screen.getByRole("region", { name: "Pendapatan 30 hari" }));
    expect(chart.getByText("Penjualan bersih diskon, per hari (WIB)")).toBeInTheDocument();
    const recent = within(screen.getByRole("region", { name: "Pesanan terbaru" }));
    expect(recent.getByText(/^Budi · .* WIB$/)).toBeInTheDocument();
    timezone = "Asia/Makassar";
  });

  it("lists the newest orders and the stock running low, each linked", () => {
    renderPage();
    const recent = within(screen.getByRole("region", { name: "Pesanan terbaru" }));
    expect(recent.getByText("INV/261211/0001")).toBeInTheDocument();
    expect(recent.getByText(/^Budi · 11 Des 2026/)).toBeInTheDocument();
    expect(recent.getByText("Dibayar")).toBeInTheDocument();
    expect(recent.getByText("Rp 165.000")).toBeInTheDocument();
    expect(recent.getByRole("link", { name: /INV\/261211\/0001/ })).toHaveAttribute(
      "href",
      "/pesanan/o1"
    );
    expect(recent.getByRole("link", { name: "Lihat semua pesanan" })).toHaveAttribute(
      "href",
      "/pesanan"
    );
    const low = within(screen.getByRole("region", { name: "Stok menipis" }));
    expect(low.getByText("Kaos Polos")).toBeInTheDocument();
    expect(low.getByText("KAOS-M")).toBeInTheDocument();
    expect(low.getByText("Sisa 2")).toBeInTheDocument();
    expect(low.getByRole("link", { name: /Kaos Polos/ })).toHaveAttribute("href", "/produk/p1");
    expect(low.getByRole("link", { name: "Lihat semua stok" })).toHaveAttribute("href", "/stok");
  });

  it("says so when there are no orders and no low stock", () => {
    state.data = { ...DATA, recent_orders: [], low_stock: [] };
    renderPage();
    expect(screen.getByText("Belum ada pesanan")).toBeInTheDocument();
    expect(screen.getByText("Semua stok aman")).toBeInTheDocument();
  });

  it("breaks revenue down by channel", () => {
    renderPage();
    const list = within(screen.getByRole("list", { name: "Pendapatan per channel" }));
    expect(list.getByText("Toko sendiri")).toBeInTheDocument();
    expect(list.getByText("Rp 2.000.000")).toBeInTheDocument();
    expect(list.getByText("Shopee")).toBeInTheDocument();
  });

  it("says so when there is no revenue yet", () => {
    state.data = { ...DATA, revenue_month: 0, revenue_by_channel: [] };
    renderPage();
    expect(screen.getByText("Belum ada pendapatan bulan ini")).toBeInTheDocument();
  });

  it("shows a skeleton while loading", () => {
    state = { isLoading: true, isError: false };
    renderPage();
    expect(screen.getByTestId("dashboard-skeleton")).toBeInTheDocument();
  });

  it("offers a retry when loading fails", () => {
    state = { isLoading: false, isError: true };
    renderPage();
    screen.getByRole("button", { name: "Coba lagi" }).click();
    expect(refetch).toHaveBeenCalled();
  });

  it("asks for nothing without order access", () => {
    renderPage([]);
    expect(useDashboard).toHaveBeenCalledWith(false);
    expect(screen.queryByTestId("tile-orders_today")).not.toBeInTheDocument();
    expect(
      screen.getByText("Ringkasan toko hanya untuk staf yang mengelola pesanan")
    ).toBeInTheDocument();
  });

  it("puts waiting COD orders on the dashboard, linked to that tab", () => {
    renderPage();
    const el = screen.getByTestId("tile-awaiting_confirmation");
    expect(el).toHaveAttribute("href", "/pesanan?status=awaiting_confirmation");
    expect(within(el).getByText("Perlu dikonfirmasi")).toBeInTheDocument();
    expect(within(el).getByText("1")).toBeInTheDocument();
  });
});

import { PermissionsProvider } from "@mono/auth/react";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Dashboard } from "../../schema";

let state: { data?: Dashboard; isLoading: boolean; isError: boolean };
const refetch = vi.fn();
const useDashboard = vi.fn((_enabled: boolean) => ({ ...state, refetch }));
vi.mock("../../hooks/use-dashboard", () => ({ useDashboard }));

const { DashboardPage } = await import("../dashboard-page");

const DATA: Dashboard = {
  orders_today: 4,
  awaiting_payment: 2,
  ready_to_ship: 3,
  revenue_month: 2350000,
  revenue_by_channel: [
    { channel_type: "own_store", amount: 2000000 },
    { channel_type: "shopee", amount: 350000 },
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
  });

  it("shows today's numbers and this month's revenue", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
    expect(tile("orders_today").getByText("4")).toBeInTheDocument();
    expect(tile("orders_today").getByText("Pesanan hari ini")).toBeInTheDocument();
    expect(tile("awaiting_payment").getByText("2")).toBeInTheDocument();
    expect(tile("ready_to_ship").getByText("3")).toBeInTheDocument();
    expect(tile("revenue_month").getByText("Rp 2.350.000")).toBeInTheDocument();
  });

  it("links the to-do tiles to the filtered order list", () => {
    renderPage();
    expect(screen.getByRole("link", { name: /Menunggu pembayaran/ })).toHaveAttribute(
      "href",
      "/pesanan?status=pending_payment"
    );
    expect(screen.getByRole("link", { name: /Siap dikirim/ })).toHaveAttribute(
      "href",
      "/pesanan?status=paid"
    );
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
});

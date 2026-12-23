import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRouter } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/render";

const switchShop = vi.fn();
vi.mock("../../actions/shop-switch.actions", () => ({
  switchShop: (id: string) => switchShop(id),
}));

const { ShopSwitcher } = await import("../shop-switcher");
const { ChooseShopPage } = await import("../choose-shop-page");
const { NoShopPage } = await import("../no-shop-page");
const { ActiveShopSync } = await import("../active-shop-sync");
const { ShopListError } = await import("../shop-list-error");

const A = { id: "s-a", name: "Toko A", slug: "toko-a", logo_url: null };
const B = { id: "s-b", name: "Toko B", slug: "toko-b", logo_url: null };

describe("shop switch", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    switchShop.mockResolvedValue({ ok: true, data: null });
  });

  it("lists every shop in the switcher and switches to the one picked", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderWithProviders(<ShopSwitcher shops={[A, B]} activeId="s-a" />);
    const trigger = screen.getByTestId("shop-switcher");
    expect(trigger).toHaveTextContent("Toko A");
    await user.click(trigger);
    expect(await screen.findByRole("option", { name: "Toko A" })).toBeInTheDocument();
    await user.click(screen.getByRole("option", { name: "Toko B" }));
    await waitFor(() => expect(switchShop).toHaveBeenCalledWith("s-b"));
  });

  it("does not switch to the shop already active", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderWithProviders(<ShopSwitcher shops={[A, B]} activeId="s-a" />);
    await user.click(screen.getByTestId("shop-switcher"));
    await user.click(await screen.findByRole("option", { name: "Toko A" }));
    expect(switchShop).not.toHaveBeenCalled();
  });

  it("shows the API's refusal and stays on the active shop", async () => {
    switchShop.mockResolvedValue({
      ok: false,
      error: { message: "Anda tidak punya akses ke toko ini", status: 403 },
    });
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderWithProviders(<ShopSwitcher shops={[A, B]} activeId="s-a" />);
    await user.click(screen.getByTestId("shop-switcher"));
    await user.click(await screen.findByRole("option", { name: "Toko B" }));
    expect(await screen.findByText("Anda tidak punya akses ke toko ini")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId("shop-switcher")).toHaveTextContent("Toko A"));
  });

  it("asks to pick a shop and saves the one picked", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderWithProviders(<ChooseShopPage shops={[A, B]} />);
    expect(screen.getByRole("heading", { name: "Pilih toko" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Toko B/ }));
    await waitFor(() => expect(switchShop).toHaveBeenCalledWith("s-b"));
  });

  it("says when the account has no shop, and offers to sign out", () => {
    renderWithProviders(<NoShopPage />);
    expect(screen.getByText("Belum ada toko untuk akun ini")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Keluar" })).toHaveAttribute("href", "/logout");
  });

  it("saves the only shop once in place of a stale one", async () => {
    const view = renderWithProviders(<ActiveShopSync shopId="s-a" />);
    view.rerender(<ActiveShopSync shopId="s-a" />);
    await waitFor(() => expect(switchShop).toHaveBeenCalledTimes(1));
    expect(switchShop).toHaveBeenCalledWith("s-a");
    expect(useRouter().push).not.toHaveBeenCalled();
  });

  it("offers a retry when saving the only shop fails, and tries again", async () => {
    switchShop.mockResolvedValueOnce({
      ok: false,
      error: { message: "Gagal menyimpan toko", status: 500 },
    });
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderWithProviders(<ActiveShopSync shopId="s-a" />);
    const retry = await screen.findByRole("button", { name: "Coba lagi" });
    expect(screen.getAllByText("Gagal menyimpan toko").length).toBeGreaterThan(0);
    await user.click(retry);
    await waitFor(() => expect(switchShop).toHaveBeenCalledTimes(2));
    expect(switchShop).toHaveBeenLastCalledWith("s-a");
  });

  it("asks for the shop list again on retry", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderWithProviders(<ShopListError />);
    expect(screen.getByText(/Daftar toko tidak dapat dimuat/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(useRouter().refresh).toHaveBeenCalled();
  });

  it("links an operator without a shop to the operator screens", () => {
    renderWithProviders(<NoShopPage operator={{ href: "/platform/toko", label: "Daftar toko" }} />);
    expect(screen.getByRole("link", { name: "Buka Daftar toko" })).toHaveAttribute(
      "href",
      "/platform/toko"
    );
  });
});

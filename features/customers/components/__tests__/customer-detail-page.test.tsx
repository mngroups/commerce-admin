import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CUSTOMER } from "@/test-utils/fixtures/customer";
import { ok } from "@/test-utils/query";
import { OWNER, renderShop } from "@/test-utils/render-shop";

const actions = { getCustomerAction: vi.fn(), updateCustomerNoteAction: vi.fn() };
vi.mock("../../actions/customers.actions", () => actions);

const { CustomerDetailPage } = await import("../customer-detail-page");

describe("CustomerDetailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.getCustomerAction.mockResolvedValue(CUSTOMER);
  });

  it("shows the profile, stats and orders with detail links", async () => {
    renderShop(<CustomerDetailPage buyerId="b1" />);
    expect(screen.getByTestId("customer-detail-skeleton")).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Budi Santoso" })).toBeInTheDocument();
    expect(screen.getByText("budi@contoh.id")).toBeInTheDocument();
    const stats = screen.getByRole("region", { name: "Ringkasan" });
    expect(within(stats).getByText("Rp 470.000")).toBeInTheDocument();
    expect(within(stats).getByText("1 Nov 2026")).toBeInTheDocument();
    const orders = screen.getByRole("region", { name: "Riwayat pesanan" });
    expect(within(orders).getByText("Selesai")).toBeInTheDocument();
    expect(
      within(orders).getByRole("link", { name: "Lihat detail INV/261210/0001" })
    ).toHaveAttribute("href", "/pesanan/o1");
    expect(actions.getCustomerAction).toHaveBeenCalledWith("b1");
  });

  it("names a buyer without a name by email", async () => {
    actions.getCustomerAction.mockResolvedValue({ ...CUSTOMER, name: null, orders: [] });
    renderShop(<CustomerDetailPage buyerId="b1" />);
    expect(await screen.findByRole("heading", { name: "budi@contoh.id" })).toBeInTheDocument();
    expect(screen.getByText("Belum ada pesanan")).toBeInTheDocument();
  });

  it("names a phone-only buyer by phone, without a stray separator", async () => {
    actions.getCustomerAction.mockResolvedValue({
      ...CUSTOMER,
      name: null,
      email: null,
      phone: "+6281234567890",
    });
    renderShop(<CustomerDetailPage buyerId="b1" />);
    const heading = await screen.findByRole("heading", { name: "+6281234567890" });
    expect(heading).toBeInTheDocument();
    expect(screen.queryByText(/^·\s*\+62/)).not.toBeInTheDocument();
  });

  it("hides order links without shop.order:view", async () => {
    renderShop(<CustomerDetailPage buyerId="b1" />, {
      permissions: OWNER.filter((p) => p !== "shop.order:view"),
    });
    await screen.findByRole("heading", { name: "Budi Santoso" });
    expect(screen.queryByRole("link", { name: /Lihat detail INV/ })).not.toBeInTheDocument();
    expect(screen.getByText("INV/261210/0001")).toBeInTheDocument();
  });

  it("saves the trimmed note", async () => {
    actions.updateCustomerNoteAction.mockResolvedValue(ok({ ...CUSTOMER, note: "VIP" }));
    renderShop(<CustomerDetailPage buyerId="b1" />);
    const note = await screen.findByRole("textbox", { name: "Catatan" });
    expect(note).toHaveValue("Suka ukuran L");
    await userEvent.clear(note);
    await userEvent.type(note, "  VIP  ");
    await userEvent.click(screen.getByRole("button", { name: "Simpan catatan" }));
    await waitFor(() => expect(actions.updateCustomerNoteAction).toHaveBeenCalledWith("b1", "VIP"));
    expect(await screen.findByText("Catatan disimpan")).toBeInTheDocument();
  });

  it("shows an error with a retry", async () => {
    actions.getCustomerAction.mockRejectedValueOnce(new Error("down"));
    renderShop(<CustomerDetailPage buyerId="b1" />);
    await userEvent.click(await screen.findByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByRole("heading", { name: "Budi Santoso" })).toBeInTheDocument();
  });
});

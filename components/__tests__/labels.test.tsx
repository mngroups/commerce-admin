import { CHANNEL_TYPES, ORDER_STATUSES } from "@mono/commerce";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CHANNEL_LABEL, ChannelBadge } from "../channel-badge";
import { ORDER_STATUS_LABEL, OrderStatusLabel } from "../order-status-label";

describe("ChannelBadge", () => {
  it("labels every channel type", () => {
    expect(Object.keys(CHANNEL_LABEL).sort()).toEqual([...CHANNEL_TYPES].sort());
    render(<ChannelBadge type="tiktok_tokopedia" />);
    expect(screen.getByText("TikTok/Tokopedia")).toBeInTheDocument();
  });

  it("uses Indonesian for the own store", () => {
    render(<ChannelBadge type="own_store" />);
    expect(screen.getByText("Toko sendiri")).toBeInTheDocument();
  });
});

describe("OrderStatusLabel", () => {
  it("labels every order status", () => {
    expect(Object.keys(ORDER_STATUS_LABEL).sort()).toEqual([...ORDER_STATUSES].sort());
  });

  it.each([
    ["pending_payment", "Menunggu pembayaran", "warning"],
    ["paid", "Dibayar", "info"],
    ["completed", "Selesai", "success"],
    ["cancelled", "Dibatalkan", "danger"],
    ["expired", "Kedaluwarsa", "default"],
    ["awaiting_confirmation", "Perlu dikonfirmasi", "warning"],
    ["returning", "Dikembalikan ke toko", "warning"],
    ["returned", "Sudah kembali", "default"],
  ] as const)("renders %s as %s", (status, label, tone) => {
    render(<OrderStatusLabel status={status} />);
    expect(screen.getByText(label).closest("[data-tone]")).toHaveAttribute("data-tone", tone);
  });
});

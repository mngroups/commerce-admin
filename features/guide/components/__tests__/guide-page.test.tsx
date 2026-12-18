import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderShop } from "@/test-utils/render-shop";

import { GuidePage } from "../guide-page";

const OWNER_ALL = [
  "shop.product:manage",
  "shop.order:view",
  "shop.order:manage",
  "shop.customer:view",
  "shop.customer:export",
  "shop.voucher:manage",
  "shop.settings:manage",
  "shop.staff:manage",
  "shop.billing:view",
];
const ORDERS_ONLY = ["shop.order:view"];
const OPERATOR = ["platform.shop:manage", "platform.billing:manage"];

const topicTitles = () =>
  screen.queryAllByRole("button", { name: /./ }).flatMap((b) => {
    const title = b.getAttribute("data-topic-title");
    return title ? [title] : [];
  });

const open = (title: string) =>
  fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${title}`) }));

const scrollIntoView = vi.fn();

beforeEach(() => {
  Element.prototype.scrollIntoView = scrollIntoView;
});

afterEach(() => {
  window.location.hash = "";
  scrollIntoView.mockClear();
});

describe("GuidePage", () => {
  it("shows an owner the setup and daily sections, all 12 topics, no platform section", () => {
    renderShop(<GuidePage />, { permissions: OWNER_ALL });
    expect(screen.getByRole("heading", { name: "Menyiapkan toko" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Pekerjaan harian" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Kelola platform" })).not.toBeInTheDocument();
    expect(topicTitles()).toHaveLength(12);
  });

  it("shows order-only staff Dashboard, Pesanan and Paket only", () => {
    renderShop(<GuidePage />, { permissions: ORDERS_ONLY });
    expect(topicTitles()).toEqual(["Paket dan batasnya", "Membaca Dashboard", "Memproses pesanan"]);
  });

  it("shows an operator Dashboard and the three platform topics", () => {
    renderShop(<GuidePage />, { permissions: OPERATOR });
    expect(topicTitles()).toEqual(["Daftar toko dan paketnya", "Tagihan toko", "Tema toko"]);
  });

  it("hides SaaS-only topics and steps in a single-shop deployment", () => {
    renderShop(<GuidePage />, { permissions: OWNER_ALL, singleShop: true });
    expect(topicTitles()).not.toContain("Tampilan toko");
    expect(topicTitles()).not.toContain("Paket dan batasnya");
    open("Pengaturan toko");
    const card = screen.getByTestId("guide-topic-pengaturan-toko");
    expect(within(card).queryByText(/“Domain”/)).not.toBeInTheDocument();
  });

  it("tells a user who can open no screen that there is no guide for them yet", () => {
    renderShop(<GuidePage />, { permissions: [] });
    expect(topicTitles()).toEqual([]);
    expect(screen.getByText("Belum ada panduan untuk akses Anda.")).toBeInTheDocument();
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
  });

  it("opens a card to numbered steps and a Buka link to its screen", () => {
    renderShop(<GuidePage />, { permissions: OWNER_ALL });
    open("Mengatur stok");
    const card = screen.getByTestId("guide-topic-stok");
    expect(within(card).getAllByRole("listitem").length).toBeGreaterThan(1);
    expect(within(card).getByRole("link", { name: "Buka Stok" })).toHaveAttribute("href", "/stok");
  });

  it("filters by search, opens matches, and offers a way back from no match", () => {
    renderShop(<GuidePage />, { permissions: OWNER_ALL });
    const search = screen.getByRole("searchbox", { name: "Cari panduan" });
    fireEvent.change(search, { target: { value: "voucher baru" } });
    expect(topicTitles()).toEqual(["Membuat voucher"]);
    expect(screen.getByRole("link", { name: "Buka Voucher" })).toBeInTheDocument();

    fireEvent.change(search, { target: { value: "zzz" } });
    expect(screen.getByText("Tidak ada panduan yang cocok.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Hapus pencarian" }));
    expect(search).toHaveValue("");
    expect(topicTitles()).toHaveLength(12);
  });

  it("opens and scrolls to the topic in the URL hash", () => {
    window.location.hash = "#pesanan";
    renderShop(<GuidePage />, { permissions: OWNER_ALL });
    const card = screen.getByTestId("guide-topic-pesanan");
    expect(within(card).getByRole("link", { name: "Buka Pesanan" })).toBeInTheDocument();
    expect(scrollIntoView).toHaveBeenCalled();
  });

  it("follows a hash change after load", () => {
    renderShop(<GuidePage />, { permissions: OWNER_ALL });
    window.location.hash = "#voucher";
    fireEvent(window, new HashChangeEvent("hashchange"));
    expect(screen.getByRole("link", { name: "Buka Voucher" })).toBeInTheDocument();
  });

  it("ignores a hash for a topic the user cannot see", () => {
    window.location.hash = "#platform-tagihan";
    renderShop(<GuidePage />, { permissions: OWNER_ALL });
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(screen.queryByRole("link", { name: /^Buka / })).not.toBeInTheDocument();
  });

  it("draws both order flows with the screen's status names", () => {
    renderShop(<GuidePage />, { permissions: OWNER_ALL });
    open("Memproses pesanan");
    const prepaid = screen.getByRole("list", { name: "Pesanan bayar di muka" });
    expect(within(prepaid).getByText("Menunggu pembayaran")).toBeInTheDocument();
    expect(within(prepaid).getByText("Selesai")).toBeInTheDocument();
    const cod = screen.getByRole("list", { name: "Pesanan COD" });
    expect(within(cod).getByText("Perlu dikonfirmasi")).toBeInTheDocument();
  });

  it("explains the filter in its own line, so a narrow header does not cut it", () => {
    renderShop(<GuidePage />, { permissions: OWNER_ALL });
    expect(
      screen.getByText("Yang tampil hanya panduan untuk layar yang bisa Anda buka.")
    ).toBeInTheDocument();
  });

  it("closes an open card", () => {
    renderShop(<GuidePage />, { permissions: OWNER_ALL });
    open("Mengatur stok");
    open("Mengatur stok");
    expect(screen.queryByRole("link", { name: "Buka Stok" })).not.toBeInTheDocument();
  });
});

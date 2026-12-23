import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BOOKABLE, COURIER, ORDER_RATES } from "@/test-utils/fixtures/order";
import { SHIPPING_ACCOUNT, SHIPPING_SETTINGS } from "@/test-utils/fixtures/shop";
import { waitForModalClosed } from "@/test-utils/modal";
import { fail, ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";
import type { Order, OrderCourier } from "../../schema";

const actions = {
  listOrdersAction: vi.fn(),
  getOrderAction: vi.fn(),
  confirmPaymentAction: vi.fn(),
  checkPaymentAction: vi.fn(),
  shipOrderAction: vi.fn(),
  completeOrderAction: vi.fn(),
  cancelOrderAction: vi.fn(),
  getCourierRatesAction: vi.fn(),
  bookCourierAction: vi.fn(),
  cancelCourierAction: vi.fn(),
  checkCourierAction: vi.fn(),
  linkCourierAction: vi.fn(),
  receiveReturnAction: vi.fn(),
  refundOrderAction: vi.fn(),
};
vi.mock("../../actions/orders.actions", () => actions);
const shipping = { getShippingAccountAction: vi.fn(), checkQuotaAction: vi.fn() };
vi.mock("@/features/shop/actions/shipping-account.actions", () => shipping);
const { OrderDetailPage } = await import("../order-detail-page");

const user = userEvent.setup();
const order = (status: Order["status"], courier?: Partial<OrderCourier>, over = {}): Order => ({
  ...BOOKABLE,
  can_book: false,
  status,
  courier: courier ? { ...COURIER, ...courier } : null,
  ...over,
});
const open = async (o: Order) => {
  actions.getOrderAction.mockResolvedValue(o);
  renderShop(<OrderDetailPage id="o1" />);
  await screen.findByRole("heading", { name: o.number });
};
const press = (name: string) => user.click(screen.getByRole("button", { name }));
const dialog = async () => within(await screen.findByRole("dialog"));
const panel = () => within(screen.getByRole("region", { name: "Kurir" }));

describe("booking a courier from the order", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    shipping.getShippingAccountAction.mockResolvedValue({ available: false });
    actions.getCourierRatesAction.mockResolvedValue(ORDER_RATES);
  });

  it("starts with the buyer's service and shows the price difference and pickup", async () => {
    await open(BOOKABLE);
    expect(screen.getByRole("button", { name: "Isi resi manual" })).toBeInTheDocument();
    await press("Pesan kurir");
    const modal = await dialog();
    const jne = await modal.findByRole("radio", { name: /JNE Reguler/ });
    expect(jne).toBeChecked();
    expect(modal.getAllByRole("radio")[0]).toBe(jne);
    expect(modal.getByText("Pilihan pembeli")).toBeInTheDocument();
    expect(modal.getByText(/\+Rp\s?2\.000 dari ongkir pembeli/)).toBeInTheDocument();
    expect(modal.getByText(/Sama dengan ongkir pembeli/)).toBeInTheDocument();
    expect(modal.getByText(/Jl\. Gudang 5, Makassar/)).toBeInTheDocument();
  });

  it("books the picked service once and waits meanwhile", async () => {
    let answer: (v: unknown) => void = () => {};
    actions.bookCourierAction.mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      })
    );
    await open(BOOKABLE);
    await press("Pesan kurir");
    const modal = await dialog();
    await user.click(await modal.findByRole("radio", { name: /SiCepat/ }));
    const confirm = modal.getByRole("button", { name: "Pesan kurir" });
    await user.click(confirm);
    expect(confirm).toBeDisabled();
    expect(actions.bookCourierAction).toHaveBeenCalledExactlyOnceWith("o1", {
      courier_code: "sicepat",
      service_code: "reg",
    });
    answer(ok(order("processing", {})));
    await waitForModalClosed();
    expect(await screen.findByText("Kurir dipesan")).toBeInTheDocument();
  });

  it("says so when Biteship has not answered yet", async () => {
    actions.bookCourierAction.mockResolvedValue(ok(order("paid", { status: "booking" })));
    await open(BOOKABLE);
    await press("Pesan kurir");
    const modal = await dialog();
    await modal.findAllByRole("radio");
    await user.click(modal.getByRole("button", { name: "Pesan kurir" }));
    expect(await screen.findByText(/Lihat langkahnya di pesanan ini/)).toBeInTheDocument();
  });

  it("shows a low balance as the API says it, with a link to top up", async () => {
    const copy = "Saldo Biteship tidak cukup. Isi saldo dulu, lalu coba lagi.";
    actions.bookCourierAction.mockResolvedValue(fail(copy));
    await open(BOOKABLE);
    await press("Pesan kurir");
    const modal = await dialog();
    await modal.findAllByRole("radio");
    actions.getOrderAction.mockResolvedValue({
      ...BOOKABLE,
      courier: { ...COURIER, status: "failed", failure: "balance" },
    });
    await user.click(modal.getByRole("button", { name: "Pesan kurir" }));
    expect(await modal.findByText(copy)).toBeInTheDocument();
    expect(await modal.findByRole("link", { name: "Buka dasbor Biteship" })).toHaveAttribute(
      "href",
      "https://dashboard.biteship.com"
    );
    expect(modal.getByRole("button", { name: "Pesan kurir" })).toBeEnabled();
  });

  it("cannot confirm without a courier", async () => {
    actions.getCourierRatesAction.mockResolvedValue({ ...ORDER_RATES, rates: [] });
    await open(BOOKABLE);
    await press("Pesan kurir");
    const modal = await dialog();
    expect(await modal.findByText(/Tidak ada kurir ke alamat ini/)).toBeInTheDocument();
    expect(modal.getByRole("button", { name: "Pesan kurir" })).toBeDisabled();
  });

  it("offers a retry when prices cannot be loaded", async () => {
    actions.getCourierRatesAction.mockRejectedValue(new Error("down"));
    await open(BOOKABLE);
    await press("Pesan kurir");
    const modal = await dialog();
    expect(await modal.findByText("Gagal memuat harga kurir")).toBeInTheDocument();
  });
});

describe("following a booked courier", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows the courier, its cost and the tracking link", async () => {
    await open(order("processing", {}));
    expect(panel().getByText("Menunggu dijemput")).toBeInTheDocument();
    expect(panel().getByText(/Rp\s?18\.500/)).toBeInTheDocument();
    const link = panel().getByRole("link", { name: "Lacak paket" });
    expect(link).toHaveAttribute("href", COURIER.tracking_url);
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.queryByRole("button", { name: "Pesan kurir" })).not.toBeInTheDocument();
  });

  it("links nothing but https and names no cost while the answer is missing", async () => {
    await open(order("paid", { status: "booking", cost: 0, tracking_url: "javascript:alert(1)" }));
    expect(panel().getByText("Menunggu jawaban Biteship")).toBeInTheDocument();
    expect(panel().queryByRole("link", { name: "Lacak paket" })).not.toBeInTheDocument();
    expect(panel().queryByText(/Rp/)).not.toBeInTheDocument();
  });

  it.each([
    ["balance", /Saldo Biteship tidak cukup/],
    ["unavailable", /Order API sudah aktif/],
    ["unanswered", /Cek dasbor Biteship sebelum memesan/],
    ["cancelled", /Kurir dibatalkan/],
    ["courier_not_found", /Kurir tidak bisa menjemput/],
    ["disposed", /Hubungi Biteship/],
    ["something_new", /Kurir gagal/],
  ])("explains %s", async (failure, copy) => {
    await open(order("processing", { status: "failed", failure }));
    expect(panel().getByText(copy)).toBeInTheDocument();
  });

  it("marks a trial booking", async () => {
    await open(order("processing", { mode: "sandbox" }));
    expect(panel().getByText("Mode uji coba")).toBeInTheDocument();
  });

  it("checks the status and says what it found", async () => {
    actions.checkCourierAction.mockResolvedValueOnce(ok(order("processing", {})));
    await open(order("processing", {}));
    await press("Periksa status");
    expect(await screen.findByText("Belum ada perubahan")).toBeInTheDocument();
    actions.checkCourierAction.mockResolvedValueOnce(ok(order("shipped", { status: "picked_up" })));
    await press("Periksa status");
    expect(await screen.findByText("Status diperbarui")).toBeInTheDocument();
  });

  it("cancels the courier after confirming", async () => {
    actions.cancelCourierAction.mockResolvedValue(
      ok(order("processing", { status: "failed", failure: "cancelled" }))
    );
    await open(order("processing", {}));
    await press("Batalkan kurir");
    const modal = await dialog();
    await user.click(modal.getByRole("button", { name: "Batalkan kurir" }));
    await waitForModalClosed();
    expect(actions.cancelCourierAction).toHaveBeenCalledWith("o1");
  });

  it("warns about a second courier before giving up on an unanswered booking", async () => {
    await open(order("paid", { status: "booking" }));
    await press("Batalkan kurir");
    expect((await dialog()).getByText(/supaya tidak datang dua kurir/)).toBeInTheDocument();
  });

  it("lets the seller name a courier that exists in Biteship without a known number", async () => {
    actions.linkCourierAction.mockResolvedValue(ok(order("processing", {})));
    await open(order("paid", { status: "booking" }));
    expect(panel().getByText(/mungkin sudah terpesan/)).toBeInTheDocument();
    expect(panel().getByRole("link", { name: "Buka dasbor Biteship" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Periksa status" })).not.toBeInTheDocument();
    await press("Isi nomor pesanan Biteship");
    const modal = await dialog();
    const save = modal.getByRole("button", { name: "Hubungkan" });
    expect(save).toBeDisabled();
    await user.type(modal.getByLabelText("Nomor pesanan Biteship"), " 6a1b2c ");
    await user.click(save);
    await waitFor(() => expect(actions.linkCourierAction).toHaveBeenCalledWith("o1", "6a1b2c"));
    await waitForModalClosed();
    expect(await screen.findByText("Kurir ditemukan")).toBeInTheDocument();
  });

  it("keeps the form open when the number belongs to another parcel", async () => {
    actions.linkCourierAction.mockResolvedValue(fail("Nomor itu bukan kurir untuk pesanan ini."));
    await open(order("paid", { status: "booking" }));
    await press("Isi nomor pesanan Biteship");
    const modal = await dialog();
    await user.type(modal.getByLabelText("Nomor pesanan Biteship"), "x1");
    await user.click(modal.getByRole("button", { name: "Hubungkan" }));
    expect(await screen.findByText(/bukan kurir untuk pesanan ini/)).toBeInTheDocument();
    expect(modal.getByLabelText("Nomor pesanan Biteship")).toHaveValue("x1");
  });

  it("says that the courier goes with a cancelled order", async () => {
    await open(order("processing", {}));
    await press("Batalkan");
    expect((await dialog()).getByText(/Kurir ikut dibatalkan/)).toBeInTheDocument();
  });

  it("takes a returned parcel in and records the refund", async () => {
    actions.receiveReturnAction.mockResolvedValue(ok(order("returned", { status: "returned" })));
    actions.refundOrderAction.mockResolvedValue(ok(order("refunded", { status: "returned" })));
    await open(order("returning", { status: "returning" }));
    actions.getOrderAction.mockResolvedValue(order("returned", { status: "returned" }));
    await press("Barang sudah diterima");
    let modal = await dialog();
    expect(modal.getByText(/Stok kembali tersedia/)).toBeInTheDocument();
    await user.click(modal.getByRole("button", { name: "Sudah diterima" }));
    await waitFor(() => expect(actions.receiveReturnAction).toHaveBeenCalledWith("o1"));
    await waitForModalClosed();
    // The closed modal stays mounted in jsdom and keeps the page aria-hidden.
    await userEvent
      .setup({ pointerEventsCheck: 0 })
      .click(await screen.findByRole("button", { name: "Catat dana dikembalikan", hidden: true }));
    modal = within(await screen.findByRole("dialog", { name: "Catat dana dikembalikan?" }));
    expect(modal.getByText(/Rp\s?235\.500/)).toBeInTheDocument();
    await user.click(modal.getByRole("button", { name: "Catat" }));
    await waitFor(() => expect(actions.refundOrderAction).toHaveBeenCalledWith("o1"));
  });
});

describe("the shop's Biteship quota on the order", () => {
  const settings = (problem: object | null) => ({
    ...SHIPPING_SETTINGS,
    account: { ...SHIPPING_ACCOUNT, quota: { ...SHIPPING_ACCOUNT.quota, problem } },
  });
  const PROBLEM = { message: "Kuota habis.", since: "2026-12-22T03:00:00.000Z" };

  beforeEach(() => vi.clearAllMocks());

  it("shows the problem with Periksa lagi, and clears it", async () => {
    shipping.getShippingAccountAction.mockResolvedValue({
      available: true,
      settings: settings(PROBLEM),
    });
    shipping.checkQuotaAction.mockResolvedValue(ok(settings(null)));
    await open(order("paid", { status: "failed", failure: "limit" }));
    expect(await panel().findByText("Kuota pesanan Biteship habis")).toBeVisible();
    await user.click(panel().getByRole("button", { name: "Periksa lagi" }));
    await waitFor(() => expect(shipping.checkQuotaAction).toHaveBeenCalled());
    await waitFor(() =>
      expect(panel().queryByText("Kuota pesanan Biteship habis")).not.toBeInTheDocument()
    );
  });

  it("keeps the shop's quota notice off a courier that did not fail", async () => {
    shipping.getShippingAccountAction.mockResolvedValue({
      available: true,
      settings: settings(PROBLEM),
    });
    await open(order("paid", { status: "pending" }));
    await waitFor(() => expect(panel().getByText("Menunggu dijemput")).toBeVisible());
    expect(panel().queryByText("Kuota pesanan Biteship habis")).not.toBeInTheDocument();
  });

  it("shows nothing while the quota is fine", async () => {
    shipping.getShippingAccountAction.mockResolvedValue({
      available: true,
      settings: settings(null),
    });
    await open(order("paid", { status: "failed", failure: "limit" }));
    await waitFor(() => expect(shipping.getShippingAccountAction).toHaveBeenCalled());
    expect(panel().queryByRole("button", { name: "Periksa lagi" })).not.toBeInTheDocument();
  });
});

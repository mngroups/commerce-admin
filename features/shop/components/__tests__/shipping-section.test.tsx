import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PANJER, SESETAN } from "@/test-utils/fixtures/region";
import {
  COURIER_RATE,
  SETTINGS,
  SHIPPING_ACCOUNT,
  SHIPPING_SETTINGS,
} from "@/test-utils/fixtures/shop";
import { waitForModalClosed } from "@/test-utils/modal";
import { fail, ok } from "@/test-utils/query";
import { OWNER, renderShop } from "@/test-utils/render-shop";

const actions = {
  updateCodAction: vi.fn(),
  getShippingAccountAction: vi.fn(),
  connectShippingAction: vi.fn(),
  updateShippingAction: vi.fn(),
  disconnectShippingAction: vi.fn(),
  tryCourierAction: vi.fn(),
  checkShippingAction: vi.fn(),
};
vi.mock("../../actions/shipping-account.actions", () => actions);
const getShopSettingsAction = vi.fn();
vi.mock("../../actions/shop.actions", () => ({ getShopSettingsAction }));
const searchRegionsAction = vi.fn();
vi.mock("@/features/regions/actions/regions.actions", () => ({ searchRegionsAction }));

const { ShippingSection } = await import("../shipping-section");

const CONNECTED = { ...SHIPPING_SETTINGS, account: SHIPPING_ACCOUNT };
const SANDBOX = { ...CONNECTED, account: { ...SHIPPING_ACCOUNT, mode: "sandbox" as const } };
const answer = (settings: object) =>
  actions.getShippingAccountAction.mockResolvedValue({ available: true, settings });
const user = userEvent.setup();

async function card() {
  const region = await screen.findByRole("region", { name: "Pengiriman" });
  await waitFor(() =>
    expect(within(region).queryByTestId("shipping-skeleton")).not.toBeInTheDocument()
  );
  return within(region);
}

describe("ShippingSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    answer(SHIPPING_SETTINGS);
    getShopSettingsAction.mockResolvedValue(SETTINGS);
    searchRegionsAction.mockResolvedValue(ok([SESETAN, PANJER]));
    actions.connectShippingAction.mockResolvedValue(ok(CONNECTED));
    actions.updateShippingAction.mockResolvedValue(ok(CONNECTED));
    actions.disconnectShippingAction.mockResolvedValue(ok(SHIPPING_SETTINGS));
  });

  it("starts the pickup form with the shop's own address", async () => {
    renderShop(<ShippingSection />);
    const region = await card();
    expect(region.getByLabelText("Kunci API Biteship")).toHaveAttribute("type", "password");
    expect(region.getByLabelText("Alamat penjemputan")).toHaveValue("Jl. Contoh 1, Makassar");
    // Only the postal code was saved: it is the summary until the seller picks a place.
    expect(region.getByText("90111")).toBeInTheDocument();
    expect(region.getByText(/Paket Starter Biteship hanya bisa 3 kurir/)).toBeInTheDocument();
    expect(region.getByRole("button", { name: "Hubungkan Biteship" })).toBeDisabled();
  });

  it("connects, then shows the webhook to set up and no key", async () => {
    actions.connectShippingAction.mockResolvedValue(
      ok({ ...CONNECTED, account: { ...SHIPPING_ACCOUNT, last_webhook_at: null } })
    );
    renderShop(<ShippingSection />);
    const region = await card();
    await user.type(region.getByLabelText("Kunci API Biteship"), "biteship_live.1");
    await user.type(region.getByLabelText("Nomor HP"), "081234567890");
    await user.click(region.getByRole("checkbox", { name: "AnterAja" }));
    // More than the Starter plan allows is the seller's own business: warn, but save.
    await user.click(region.getByRole("button", { name: "Hubungkan Biteship" }));
    await waitFor(() =>
      expect(actions.connectShippingAction).toHaveBeenCalledWith({
        api_key: "biteship_live.1",
        couriers: ["jne", "jnt", "sicepat", "anteraja"],
        pickup: {
          name: "Toko Contoh",
          phone: "081234567890",
          address: "Jl. Contoh 1, Makassar",
          postal_code: "90111",
        },
      })
    );
    expect(await region.findByText("Belum ada webhook masuk")).toBeInTheDocument();
    // No webhook yet: Lanjutan opens by itself with the values to copy.
    expect(region.getByRole("button", { name: /^Lanjutan/ })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    expect(region.getByText(SHIPPING_ACCOUNT.webhook.url)).toBeInTheDocument();
    expect(region.getByText(SHIPPING_ACCOUNT.webhook.header)).toBeInTheDocument();
    expect(region.getByText(SHIPPING_ACCOUNT.webhook.secret)).toBeInTheDocument();
    expect(region.getByText(/Nyalakan retry di Biteship/)).toBeInTheDocument();
    expect(region.queryByLabelText("Kunci API Biteship")).not.toBeInTheDocument();
    expect(region.queryByDisplayValue("biteship_live.1")).not.toBeInTheDocument();
  });

  it("advises which Biteship plan fits which volume, set after connecting", async () => {
    renderShop(<ShippingSection />);
    const region = await card();
    expect(region.getByText("Paket Biteship yang cocok")).toBeInTheDocument();
    expect(region.getByText(/Starter cukup untuk sampai 100 pesanan sebulan/)).toBeInTheDocument();
    expect(region.getByText(/diatur setelah akun dihubungkan/)).toBeInTheDocument();
    expect(region.queryByText(/Pilih paket/)).not.toBeInTheDocument();
  });

  it("warns about the Starter plan above three couriers", async () => {
    renderShop(<ShippingSection />);
    const region = await card();
    const note = () => region.getByTestId("starter-note");
    const calm = note().className;
    await user.click(region.getByRole("checkbox", { name: "AnterAja" }));
    expect(note().className).not.toBe(calm);
  });

  it("needs at least one courier and valid pickup details", async () => {
    renderShop(<ShippingSection />);
    const region = await card();
    for (const name of ["JNE", "J&T Express", "SiCepat"])
      await user.click(region.getByRole("checkbox", { name }));
    expect(await region.findByText("Pilih minimal satu kurir")).toBeInTheDocument();
    // A place without a postal code cannot be a pickup address.
    searchRegionsAction.mockResolvedValue(ok([{ ...SESETAN, postal_code: "" }]));
    await user.click(region.getByRole("button", { name: "Ganti" }));
    await user.type(region.getByLabelText("Kecamatan atau kelurahan"), "sesetan");
    await user.click(await region.findByRole("button", { name: /Sesetan, Denpasar Selatan/ }));
    expect(await region.findByText("Kode pos harus 5 angka")).toBeInTheDocument();
    expect(region.getByRole("button", { name: "Hubungkan Biteship" })).toBeDisabled();
  });

  it("shows an API error as it is", async () => {
    actions.connectShippingAction.mockResolvedValue(fail("Kunci API Biteship tidak valid"));
    renderShop(<ShippingSection />);
    const region = await card();
    await user.type(region.getByLabelText("Kunci API Biteship"), "x");
    await user.type(region.getByLabelText("Nomor HP"), "081234567890");
    await user.click(region.getByRole("button", { name: "Hubungkan Biteship" }));
    expect(await screen.findByText("Kunci API Biteship tidak valid")).toBeInTheDocument();
  });

  it("shows an active webhook, copies a value and saves edits", async () => {
    answer(CONNECTED);
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    renderShop(<ShippingSection />);
    const region = await card();
    expect(region.queryByText("Belum ada webhook masuk")).not.toBeInTheDocument();
    expect(region.queryByText(/Webhook aktif/)).not.toBeInTheDocument();
    await user.click(region.getByRole("button", { name: /^Lanjutan/ }));
    expect(region.getByText(/Webhook aktif/)).toBeInTheDocument();
    expect(region.queryByText("Mode uji coba")).not.toBeInTheDocument();
    await user.click(region.getByRole("button", { name: "Salin Secret" }));
    expect(writeText).toHaveBeenCalledWith("rahasia-webhook");
    const save = region.getByRole("button", { name: "Simpan" });
    expect(save).toBeDisabled();
    await user.click(region.getByRole("button", { name: /^Tempat penjemputan/ }));
    await user.click(region.getByRole("button", { name: "Ganti" }));
    await user.type(region.getByLabelText("Kecamatan atau kelurahan"), "sesetan");
    await user.click(await region.findByRole("button", { name: /Sesetan, Denpasar Selatan/ }));
    expect(
      region.getByText("Sesetan, Denpasar Selatan, Kota Denpasar, Bali 80223")
    ).toBeInTheDocument();
    await user.click(save);
    await waitFor(() =>
      expect(actions.updateShippingAction).toHaveBeenCalledWith({
        couriers: ["jne", "sicepat"],
        pickup: { ...SHIPPING_ACCOUNT.pickup, postal_code: "80223" },
      })
    );
  });

  it("folds a saved pickup address, and keeps it when couriers are saved", async () => {
    answer(CONNECTED);
    renderShop(<ShippingSection />);
    const region = await card();
    const pickup = region.getByRole("button", { name: /^Tempat penjemputan/ });
    expect(pickup).toHaveAttribute("aria-expanded", "false");
    expect(pickup).toHaveTextContent("Jl. Gudang 5, Makassar");
    expect(region.queryByLabelText("Nama pengirim")).not.toBeInTheDocument();
    expect(region.getByRole("switch", { name: "Terima COD" })).toBeInTheDocument();
    expect(region.getByLabelText("Batas nilai COD")).toBeInTheDocument();
    await user.click(region.getByRole("checkbox", { name: "AnterAja" }));
    await user.click(region.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.updateShippingAction).toHaveBeenCalledWith({
        couriers: ["jne", "sicepat", "anteraja"],
        pickup: SHIPPING_ACCOUNT.pickup,
      })
    );
    // A value edited, then folded away, is still the one saved.
    await user.click(pickup);
    await user.clear(region.getByLabelText("Nama pengirim"));
    await user.type(region.getByLabelText("Nama pengirim"), "Gudang Baru");
    await user.click(pickup);
    expect(region.queryByLabelText("Nama pengirim")).not.toBeInTheDocument();
    await user.click(region.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.updateShippingAction).toHaveBeenLastCalledWith({
        couriers: ["jne", "sicepat", "anteraja"],
        pickup: { ...SHIPPING_ACCOUNT.pickup, name: "Gudang Baru" },
      })
    );
  });

  it("keeps the pickup address open while a field in it has an error", async () => {
    answer(CONNECTED);
    renderShop(<ShippingSection />);
    const region = await card();
    const pickup = region.getByRole("button", { name: /^Tempat penjemputan/ });
    await user.click(pickup);
    await user.clear(region.getByLabelText("Alamat penjemputan"));
    expect(await region.findByText("Wajib diisi")).toBeInTheDocument();
    await user.click(pickup);
    // It cannot close while the error stands: the reason Simpan is disabled stays in sight.
    expect(pickup).toHaveAttribute("aria-expanded", "true");
    expect(region.getByText("Wajib diisi")).toBeInTheDocument();
    expect(region.getByRole("button", { name: "Simpan" })).toBeDisabled();
    // Fixed, it folds again.
    await user.type(region.getByLabelText("Alamat penjemputan"), "Jl. Baru 1");
    await waitFor(() => expect(region.queryByText("Wajib diisi")).not.toBeInTheDocument());
    await user.click(pickup);
    expect(pickup).toHaveAttribute("aria-expanded", "false");
    expect(region.getByRole("button", { name: "Simpan" })).toBeEnabled();
  });

  it("opens the pickup address by itself when the saved one is incomplete", async () => {
    answer({
      ...CONNECTED,
      account: { ...SHIPPING_ACCOUNT, pickup: { ...SHIPPING_ACCOUNT.pickup, phone: "" } },
    });
    renderShop(<ShippingSection />);
    const region = await card();
    expect(region.getByRole("button", { name: /^Tempat penjemputan/ })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    expect(region.getByLabelText("Nomor HP")).toHaveValue("");
    // The webhook has arrived, so Lanjutan stays closed.
    expect(region.getByRole("button", { name: /^Lanjutan/ })).toHaveAttribute(
      "aria-expanded",
      "false"
    );
  });

  it("replaces the key, keeping couriers and pickup", async () => {
    answer(CONNECTED);
    renderShop(<ShippingSection />);
    const region = await card();
    await user.click(region.getByRole("button", { name: "Ganti kunci" }));
    expect(region.getByLabelText("Alamat penjemputan")).toHaveValue("Jl. Gudang 5, Makassar");
    expect(region.getByRole("checkbox", { name: "SiCepat" })).toBeChecked();
    expect(region.getByRole("checkbox", { name: "J&T Express" })).not.toBeChecked();
    await user.click(region.getByRole("button", { name: "Batal" }));
    expect(region.queryByLabelText("Kunci API Biteship")).not.toBeInTheDocument();
  });

  it("disconnects after confirming", async () => {
    answer(CONNECTED);
    renderShop(<ShippingSection />);
    const region = await card();
    await user.click(region.getByRole("button", { name: "Putuskan" }));
    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.getByText(/pembeli kembali melihat ongkir tetap/i)).toBeInTheDocument();
    await user.click(dialog.getByRole("button", { name: "Putuskan" }));
    await waitFor(() => expect(actions.disconnectShippingAction).toHaveBeenCalled());
    await waitForModalClosed();
    expect(await region.findByLabelText("Kunci API Biteship")).toBeInTheDocument();
  });

  it("says a test key does not serve buyers, and lets the seller try it", async () => {
    answer(SANDBOX);
    actions.tryCourierAction.mockResolvedValueOnce(ok({ rates: [COURIER_RATE], booking: null }));
    actions.tryCourierAction.mockResolvedValueOnce(
      ok({ rates: [], booking: { tracking_number: "WYB-1", status: "confirmed" } })
    );
    renderShop(<ShippingSection />);
    const region = await card();
    expect(region.getByText("Mode uji coba")).toBeInTheDocument();
    expect(region.getByText(/Pembeli masih melihat ongkir tetap/)).toBeInTheDocument();
    await user.click(region.getByRole("button", { name: "Coba ongkir dan pesan kurir" }));
    const dialog = within(await screen.findByRole("dialog"));
    await user.type(dialog.getByLabelText("Kecamatan atau kelurahan"), "sesetan");
    await user.click(await dialog.findByRole("button", { name: /Sesetan, Denpasar Selatan/ }));
    await user.click(dialog.getByRole("button", { name: "Cek ongkir" }));
    await user.click(await dialog.findByRole("radio", { name: /JNE Reguler/ }));
    expect(dialog.getByText(/Rp\s?18\.500/)).toBeInTheDocument();
    await user.click(dialog.getByRole("button", { name: "Pesan kurir uji coba" }));
    expect(await dialog.findByText(/WYB-1/)).toBeInTheDocument();
    expect(actions.tryCourierAction).toHaveBeenLastCalledWith({
      postal_code: "80223",
      book: { courier_code: "jne", service_code: "reg" },
    });
  });

  it("says why buyers get no courier, and checks again", async () => {
    const problem = { message: "Saldo Biteship tidak cukup.", since: "2026-12-17T03:52:00.000Z" };
    const broken = { ...CONNECTED, account: { ...SHIPPING_ACCOUNT, problem } };
    answer(broken);
    actions.checkShippingAction.mockResolvedValueOnce(ok(broken));
    actions.checkShippingAction.mockResolvedValueOnce(ok(CONNECTED));
    renderShop(<ShippingSection />);
    const region = await card();
    expect(region.getByText("Saldo Biteship tidak cukup.")).toBeInTheDocument();
    expect(region.getByRole("link", { name: "Buka dasbor Biteship" })).toBeInTheDocument();
    await user.click(region.getByRole("button", { name: "Periksa lagi" }));
    expect(await screen.findByText("Biteship masih menolak cek ongkir")).toBeInTheDocument();
    await user.click(region.getByRole("button", { name: "Periksa lagi" }));
    expect(await screen.findByText("Ongkir kurir sudah jalan lagi")).toBeInTheDocument();
    expect(region.queryByText("Saldo Biteship tidak cukup.")).not.toBeInTheDocument();
  });

  it("says when no courier reaches the trial address", async () => {
    answer(SANDBOX);
    actions.tryCourierAction.mockResolvedValue(ok({ rates: [], booking: null }));
    renderShop(<ShippingSection />);
    const region = await card();
    await user.click(region.getByRole("button", { name: "Coba ongkir dan pesan kurir" }));
    const dialog = within(await screen.findByRole("dialog"));
    await user.type(dialog.getByLabelText("Kecamatan atau kelurahan"), "sesetan");
    await user.click(await dialog.findByRole("button", { name: /Sesetan, Denpasar Selatan/ }));
    await user.click(dialog.getByRole("button", { name: "Cek ongkir" }));
    expect(await dialog.findByText("Tidak ada kurir ke kode pos ini")).toBeInTheDocument();
  });

  it("is hidden on 503 and without shop.settings:manage", async () => {
    actions.getShippingAccountAction.mockResolvedValue({ available: false });
    const { unmount } = renderShop(<ShippingSection />);
    await waitFor(() =>
      expect(screen.queryByRole("region", { name: "Pengiriman" })).not.toBeInTheDocument()
    );
    unmount();
    actions.getShippingAccountAction.mockClear();
    renderShop(<ShippingSection />, {
      permissions: OWNER.filter((p) => p !== "shop.settings:manage"),
    });
    expect(actions.getShippingAccountAction).not.toHaveBeenCalled();
    expect(screen.queryByRole("region", { name: "Pengiriman" })).not.toBeInTheDocument();
  });

  it("turns COD on only with a live account, and explains the fee", async () => {
    actions.updateCodAction.mockResolvedValue(ok(CONNECTED));
    answer(CONNECTED);
    renderShop(<ShippingSection />);
    const region = await card();
    expect(
      region.getByText("Biaya COD ditanggung toko dan dipotong Biteship.")
    ).toBeInTheDocument();
    await user.click(region.getByRole("switch", { name: "Terima COD" }));
    await user.click(region.getByRole("button", { name: "Simpan COD" }));
    await waitFor(() =>
      expect(actions.updateCodAction).toHaveBeenCalledWith({ enabled: true, limit: 1_000_000 })
    );
  });

  it("keeps COD off with a test key", async () => {
    answer(SANDBOX);
    renderShop(<ShippingSection />);
    const region = await card();
    expect(region.getByRole("switch", { name: "Terima COD" })).toBeDisabled();
    expect(
      region.getByText("COD hanya bisa dinyalakan dengan kunci live Biteship.")
    ).toBeInTheDocument();
  });

  it("refuses a limit above Rp15.000.000 in the form", async () => {
    answer(CONNECTED);
    renderShop(<ShippingSection />);
    const region = await card();
    const limit = region.getByLabelText("Batas nilai COD");
    await user.clear(limit);
    await user.type(limit, "15000001");
    expect(await region.findByText("Maksimal Rp 15.000.000")).toBeInTheDocument();
    expect(region.getByRole("button", { name: "Simpan COD" })).toBeDisabled();
  });

  it("says test keys are for mode uji only", async () => {
    renderShop(<ShippingSection />);
    expect(
      await (await card()).findByText(/Kunci uji coba hanya untuk toko mode uji/)
    ).toBeTruthy();
  });

  it("asks for a test key in mode uji, where the test account serves buyers", async () => {
    getShopSettingsAction.mockResolvedValue({ ...SETTINGS, is_sandbox: true });
    renderShop(<ShippingSection />);
    expect(await (await card()).findByText(/pakai kunci uji coba/)).toBeTruthy();
  });

  it("says the test account serves buyers in mode uji", async () => {
    getShopSettingsAction.mockResolvedValue({ ...SETTINGS, is_sandbox: true });
    answer(SANDBOX);
    renderShop(<ShippingSection />);
    expect(
      await (await card()).findByText(/pembeli melihat ongkir dari akun uji coba/)
    ).toBeTruthy();
  });
});

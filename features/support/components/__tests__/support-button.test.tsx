import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { shopKey } from "@/features/shop/shop-context";
import { waitForModalClosed } from "@/test-utils/modal";
import { renderShop } from "@/test-utils/render-shop";

import type { SupportConfig } from "../../message";
import { SupportButton } from "../support-button";

let pathname = "/pesanan";
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  usePathname: () => pathname,
}));

const CONFIG: SupportConfig = { whatsapp: "6281234567890", hours: "Senin–Jumat, 09.00–17.00 WIB" };

function renderButton(config = CONFIG) {
  return renderShop(
    <SupportButton config={config} shopName="Kopi Senja" shopId="s1-abcdef-123" reporter="budi" />
  );
}

const dialog = () => screen.getByRole("dialog");

async function openDialog(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Bantuan" }));
  return dialog();
}

/** The message carried by the last wa.me link opened. */
const sentText = (open: ReturnType<typeof vi.fn>) => {
  const url = new URL(open.mock.calls.at(-1)?.[0] as string);
  return url.searchParams.get("text") ?? "";
};

describe("SupportButton", () => {
  let open: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    pathname = "/pesanan";
    open = vi.fn();
    vi.stubGlobal("open", open);
    window.history.replaceState(null, "", "/pesanan?q=budi#atas");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("asks the three questions and shows what is sent with them", async () => {
    const user = userEvent.setup();
    renderButton();
    const d = await openDialog(user);
    expect(within(d).getByText("Minta bantuan")).toBeVisible();
    expect(within(d).getByText("Apa yang terjadi?")).toBeVisible();
    expect(within(d).queryByText("Siapa yang terdampak?")).not.toBeInTheDocument();
    await user.click(within(d).getByText("Data yang ikut terkirim"));
    expect(within(d).getByText("Kopi Senja")).toBeVisible();
    expect(within(d).getByText("http://localhost:3000/pesanan")).toBeVisible();
    expect(within(d).getByText("budi")).toBeVisible();
    expect(within(d).getByText(/Jam layanan: Senin–Jumat, 09.00–17.00 WIB\./)).toBeVisible();
    expect(within(d).getByRole("link", { name: "Baca Panduan" })).toHaveAttribute(
      "href",
      "/panduan"
    );
  });

  it("hides the hours line without hours", async () => {
    const user = userEvent.setup();
    renderButton({ ...CONFIG, hours: null });
    const d = await openDialog(user);
    expect(within(d).queryByText(/Jam layanan/)).not.toBeInTheDocument();
  });

  it("refuses to send until the answers are complete", async () => {
    const user = userEvent.setup();
    renderButton();
    const d = await openDialog(user);
    await user.click(within(d).getByRole("button", { name: "Kirim lewat WhatsApp" }));
    expect(await within(d).findByText("Pilih jenis kendala")).toBeVisible();
    expect(within(d).getByText("Ceritakan minimal 10 karakter")).toBeVisible();

    await user.click(within(d).getByLabelText(/Pesanan, pembayaran, ongkir/));
    await user.type(
      within(d).getByLabelText("Ceritakan singkat"),
      "Ongkir tidak muncul di checkout"
    );
    await user.click(within(d).getByRole("button", { name: "Kirim lewat WhatsApp" }));
    expect(await within(d).findByText("Pilih siapa yang terdampak")).toBeVisible();
    expect(open).not.toHaveBeenCalled();
  });

  it("opens WhatsApp to the support number with the full report, then closes", async () => {
    const user = userEvent.setup();
    renderButton();
    const d = await openDialog(user);
    await user.click(within(d).getByLabelText(/Pesanan, pembayaran, ongkir/));
    await user.click(within(d).getByLabelText("Sebagian pembeli"));
    await user.type(
      within(d).getByLabelText("Ceritakan singkat"),
      "Ongkir tidak muncul di checkout"
    );
    await user.type(within(d).getByLabelText("Nomor pesanan (opsional)"), "ORD-77");
    await user.click(within(d).getByRole("button", { name: "Kirim lewat WhatsApp" }));

    await waitFor(() => expect(open).toHaveBeenCalledOnce());
    const [url, target, features] = open.mock.calls[0];
    expect(url).toMatch(/^https:\/\/wa\.me\/6281234567890\?text=/);
    expect(target).toBe("_blank");
    expect(features).toBe("noopener,noreferrer");
    const text = sentText(open);
    expect(text).toContain("[Bantuan Omza] Tingkat: Tinggi");
    expect(text).toContain("Toko: Kopi Senja (s1-abcde)");
    expect(text).toContain("Terdampak: Sebagian pembeli");
    expect(text).toContain("Kejadian: Ongkir tidak muncul di checkout");
    expect(text).toContain("Nomor pesanan: ORD-77");
    expect(text).toContain("Halaman: http://localhost:3000/pesanan\n");
    expect(text).not.toContain("q=budi");
    expect(text).toContain("Pelapor: budi");
    await waitFor(() => expect(dialog()).toHaveAttribute("data-state", "closed"));
  });

  it("writes the time in the shop's zone when its settings are cached", async () => {
    const user = userEvent.setup();
    const { qc } = renderButton();
    qc.setQueryData(shopKey("s1-abcdef-123", "settings"), { timezone: "Asia/Jayapura" });
    const d = await openDialog(user);
    await user.click(within(d).getByText("Data yang ikut terkirim"));
    expect(within(d).getByText(/WIT$/)).toBeVisible();
  });

  it("copies the report and says so", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    renderButton();
    const d = await openDialog(user);
    await user.click(within(d).getByLabelText(/Pertanyaan, tampilan/));
    await user.type(within(d).getByLabelText("Ceritakan singkat"), "Cara mengganti logo toko?");
    await user.click(within(d).getByRole("button", { name: "Salin pesan" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledOnce());
    expect(writeText.mock.calls[0][0]).toContain("[Bantuan Omza] Tingkat: Biasa");
    expect(writeText.mock.calls[0][0]).not.toContain("Terdampak");
    expect(await screen.findByText("Pesan disalin")).toBeInTheDocument();
  });

  it("says when copying is refused", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
    renderButton();
    const d = await openDialog(user);
    await user.click(within(d).getByLabelText(/Toko atau checkout/));
    await user.click(within(d).getByLabelText("Semua pembeli"));
    await user.type(within(d).getByLabelText("Ceritakan singkat"), "Checkout tidak bisa dibuka");
    await user.click(within(d).getByRole("button", { name: "Salin pesan" }));
    expect(await screen.findByText(/Pesan tidak bisa disalin/)).toBeInTheDocument();
  });

  it("keeps the answers after a close, and clears them on another page", async () => {
    const user = userEvent.setup();
    const { rerender } = renderButton();
    let d = await openDialog(user);
    await user.type(within(d).getByLabelText("Ceritakan singkat"), "Teks yang belum terkirim");
    await user.click(within(d).getByRole("button", { name: "Tutup" }));
    await waitForModalClosed();
    // jsdom: vaul's exit animation never ends, so the page keeps aria-hidden and loses its names.
    await user.click(screen.getByText("Bantuan", { selector: "span" }));
    d = dialog();
    expect(within(d).getByLabelText("Ceritakan singkat")).toHaveValue("Teks yang belum terkirim");

    pathname = "/produk";
    act(() =>
      rerender(
        <SupportButton
          config={CONFIG}
          shopName="Kopi Senja"
          shopId="s1-abcdef-123"
          reporter="budi"
        />
      )
    );
    expect(within(dialog()).getByLabelText("Ceritakan singkat")).toHaveValue("");
  });

  it("writes '-' for the shop when there is no active org", async () => {
    const user = userEvent.setup();
    renderShop(<SupportButton config={CONFIG} shopName={null} shopId={null} reporter="op" />);
    const d = await openDialog(user);
    await user.click(within(d).getByLabelText(/Pertanyaan, tampilan/));
    await user.type(within(d).getByLabelText("Ceritakan singkat"), "Pertanyaan operator saja");
    await user.click(within(d).getByRole("button", { name: "Kirim lewat WhatsApp" }));
    await waitFor(() => expect(open).toHaveBeenCalledOnce());
    expect(sentText(open)).toContain("Toko: -");
  });
});

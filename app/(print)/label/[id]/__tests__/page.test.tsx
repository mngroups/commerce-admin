import { ApiError } from "@mono/auth";
import { render, screen } from "@testing-library/react";
import { redirect } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getShippingLabelAction = vi.fn();
vi.mock("@/features/orders/actions/orders.actions", () => ({ getShippingLabelAction }));

const { default: LabelPage } = await import("../page");

const params = Promise.resolve({ id: "o1" });
const LABEL = {
  shop_name: "Toko Contoh",
  order_number: "INV/261219/0001",
  tracking_number: "WYB-1",
  courier: "jne",
  service: "reg",
  sender: { name: "Gudang", phone: "0811", address: "Jl. Toko 1", postal_code: "90231" },
  receiver: { name: "Budi", phone: "0812", address: "Jl. Mawar 1, Tebet", postal_code: "12810" },
  items: [{ name: "Kaos (M)", qty: 2 }],
  weight_grams: 600,
  cod_amount: 100000,
  note: "Pagar hijau",
};

describe("/label/[id]", () => {
  beforeEach(() => vi.clearAllMocks());

  it("opens Biteship's own label when the plan has it", async () => {
    getShippingLabelAction.mockResolvedValue({ source: "biteship", url: "https://b.test/l.pdf" });
    await LabelPage({ params });
    expect(getShippingLabelAction).toHaveBeenCalledWith("o1");
    expect(redirect).toHaveBeenCalledWith("https://b.test/l.pdf");
  });

  it("prints its own label with the waybill barcode, COD and both parties", async () => {
    getShippingLabelAction.mockResolvedValue({ source: "omza", label: LABEL });
    render(await LabelPage({ params }));
    expect(screen.getByRole("img", { name: "Barcode WYB-1" })).toBeInTheDocument();
    expect(screen.getByText("WYB-1")).toBeInTheDocument();
    expect(screen.getByText(/COD/)).toHaveTextContent("100.000");
    expect(screen.getByText("Budi")).toBeInTheDocument();
    expect(screen.getByText("Gudang")).toBeInTheDocument();
    expect(screen.getByText("2 × Kaos (M)")).toBeInTheDocument();
    expect(screen.getByText("Catatan: Pagar hijau")).toBeInTheDocument();
    expect(screen.getByText(/0,6 kg/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cetak" })).toBeInTheDocument();
  });

  it("prints no COD box or barcode it cannot make", async () => {
    getShippingLabelAction.mockResolvedValue({
      source: "omza",
      label: {
        ...LABEL,
        cod_amount: 0,
        tracking_number: "résumé",
        note: null,
        sender: { ...LABEL.sender, phone: "", postal_code: "" },
      },
    });
    render(await LabelPage({ params }));
    expect(screen.queryByText(/COD/)).toBeNull();
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByText("résumé")).toBeInTheDocument();
  });

  it("says why it cannot print, and sends a signed-out user to log in", async () => {
    getShippingLabelAction.mockRejectedValue(
      new ApiError("Label bisa dicetak setelah pesanan punya nomor resi", 409, 409)
    );
    render(await LabelPage({ params }));
    expect(screen.getByRole("alert")).toHaveTextContent("nomor resi");
    getShippingLabelAction.mockRejectedValue(new ApiError("Unauthorized", 401, 401));
    await LabelPage({ params });
    expect(redirect).toHaveBeenCalledWith("/login");
    getShippingLabelAction.mockRejectedValue(new Error("boom"));
    render(await LabelPage({ params }));
    expect(screen.getByText("Gagal memuat label")).toBeInTheDocument();
  });
});

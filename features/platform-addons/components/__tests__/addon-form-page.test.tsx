import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRouter } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ADDON } from "@/test-utils/fixtures/addon";
import { ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

const actions = {
  listCatalogAction: vi.fn(),
  createAddonAction: vi.fn(),
  updateAddonAction: vi.fn(),
};
vi.mock("../../actions/platform-addons.actions", () => actions);

const { AddonFormPage } = await import("../addon-form");
const user = () => userEvent.setup({ pointerEventsCheck: 0 });
const push = () => useRouter().push;

describe("AddonFormPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.listCatalogAction.mockResolvedValue([ADDON]);
    actions.createAddonAction.mockResolvedValue(ok(ADDON));
    actions.updateAddonAction.mockResolvedValue(ok(ADDON));
  });

  it("catalog form validates price and code slug, then creates", async () => {
    renderShop(<AddonFormPage />);
    const u = user();
    await u.type(screen.getByLabelText("Kode"), "Setup Iklan");
    await u.type(screen.getByLabelText("Nama"), "Setup Iklan TikTok");
    await u.type(screen.getByLabelText("Ringkasan"), "Akun iklan siap jalan.");
    await u.type(screen.getByLabelText("Deskripsi"), "Yang dikerjakan: pixel.");
    await u.click(screen.getByRole("checkbox", { name: "Nomor WhatsApp" }));
    await u.click(screen.getByRole("switch", { name: "Aktif dijual" }));
    await u.click(screen.getByRole("button", { name: "Simpan" }));
    expect(
      await screen.findByText("Kode hanya huruf kecil, angka dan tanda hubung")
    ).toBeInTheDocument();
    expect(screen.getByText("Isi harga dulu sebelum mengaktifkan")).toBeInTheDocument();
    expect(actions.createAddonAction).not.toHaveBeenCalled();

    await u.clear(screen.getByLabelText("Kode"));
    await u.type(screen.getByLabelText("Kode"), "ads-setup-tiktok");
    await u.type(screen.getByLabelText("Harga"), "500000");
    await u.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.createAddonAction).toHaveBeenCalledWith({
        code: "ads-setup-tiktok",
        name: "Setup Iklan TikTok",
        summary: "Akun iklan siap jalan.",
        description: "Yang dikerjakan: pixel.",
        price: 500_000,
        form_fields: ["contact_whatsapp"],
        active: true,
        position: 0,
        tagline: "",
        highlights: [],
        icon: "sparkles",
        color: "teal",
      })
    );
    expect(push()).toHaveBeenCalledWith("/platform/add-ons?tab=katalog");
  });

  it("edits an add-on from the catalog", async () => {
    renderShop(<AddonFormPage id="a1" />);
    const u = user();
    const name = await screen.findByDisplayValue("Setup Iklan Meta");
    expect(screen.getByLabelText("Harga")).toHaveValue("750.000");
    await u.clear(name);
    await u.type(name, "Setup Iklan Meta Pro");
    await u.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.updateAddonAction).toHaveBeenCalledWith(
        "a1",
        expect.objectContaining({ name: "Setup Iklan Meta Pro", price: 750_000 })
      )
    );
  });

  it("edits tagline, icon, colour and points", async () => {
    actions.listCatalogAction.mockResolvedValue([{ ...ADDON, highlights: ["Satu"], tagline: "" }]);
    renderShop(<AddonFormPage id="a1" />);
    const u = user();
    await screen.findByDisplayValue("Setup Iklan Meta");
    await u.type(screen.getByLabelText("Subjudul"), "Iklan FB");
    fireEvent.click(screen.getByRole("combobox", { name: "Ikon" }));
    fireEvent.click(await screen.findByRole("option", { name: "Musik" }));
    fireEvent.click(screen.getByRole("combobox", { name: "Warna" }));
    fireEvent.click(await screen.findByRole("option", { name: "Ungu" }));
    await u.click(screen.getByRole("button", { name: "Tambah poin" }));
    await u.type(screen.getByLabelText("Poin 2"), "Dua");
    await u.click(screen.getByRole("button", { name: "Tambah poin" }));
    await u.type(screen.getByLabelText("Poin 3"), "Tiga");
    await u.click(screen.getByRole("button", { name: "Hapus poin 2" }));
    await u.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.updateAddonAction).toHaveBeenCalledWith(
        "a1",
        expect.objectContaining({
          tagline: "Iklan FB",
          icon: "music",
          color: "violet",
          highlights: ["Satu", "Tiga"],
        })
      )
    );
  });

  it("Tambah poin stops at five", async () => {
    renderShop(<AddonFormPage id="a1" />);
    await screen.findByDisplayValue("Setup Iklan Meta");
    expect(screen.getAllByLabelText(/^Poin \d$/)).toHaveLength(5);
    expect(screen.getByRole("button", { name: "Tambah poin" })).toBeDisabled();
  });

  it("an unknown id says so", async () => {
    renderShop(<AddonFormPage id="zz" />);
    expect(await screen.findByText("Add-on tidak ditemukan")).toBeInTheDocument();
  });
});

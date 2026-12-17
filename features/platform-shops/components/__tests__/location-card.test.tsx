import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EMPTY_LOCATION, LOCATION } from "@/test-utils/fixtures/location";
import { SESETAN } from "@/test-utils/fixtures/region";
import { ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

const actions = {
  getPlatformLocationAction: vi.fn(),
  setPlatformLocationAction: vi.fn(),
};
vi.mock("../../actions/platform-shops.actions", () => actions);
const searchRegionsAction = vi.fn();
vi.mock("@/features/regions/actions/regions.actions", () => ({ searchRegionsAction }));

const { LocationCard } = await import("../location-card");

const user = () => userEvent.setup({ pointerEventsCheck: 0 });
const card = () => screen.findByRole("region", { name: "Lokasi toko" });
const box = (region: HTMLElement, name: string) => within(region).getByRole("textbox", { name });

const UBUD = {
  code: "51.03.05.2001",
  village: "Ubud",
  district: "Ubud",
  district_code: "51.03.05",
  city: "Kabupaten Gianyar",
  province: "Bali",
  postal_code: "80571",
};

async function pickPlace(region: HTMLElement, text: string, name: RegExp) {
  await user().type(within(region).getByLabelText("Kecamatan atau kelurahan"), text);
  await user().click(await within(region).findByRole("button", { name }));
}

describe("LocationCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    searchRegionsAction.mockResolvedValue(ok([SESETAN, UBUD]));
  });

  it("shows the saved location and edits it prefilled", async () => {
    actions.getPlatformLocationAction.mockResolvedValue(LOCATION);
    actions.setPlatformLocationAction.mockResolvedValue(
      ok({ ...LOCATION, service_radius_m: 3000 })
    );
    renderShop(<LocationCard shopId="s1" />);
    const region = await card();
    expect(
      await within(region).findByText("Jl. Teuku Umar 1, Denpasar Barat, Denpasar, Bali 80113")
    ).toBeInTheDocument();
    await user().click(within(region).getByRole("button", { name: "Ubah lokasi" }));
    // An address saved before pickers has no village: its own parts are the summary.
    expect(within(region).getByText("Denpasar Barat, Denpasar, Bali 80113")).toBeInTheDocument();
    expect(
      within(region).queryByRole("textbox", { name: "Kota/Kabupaten" })
    ).not.toBeInTheDocument();
    expect(
      within(region).queryByRole("textbox", { name: "Kode wilayah (Kemendagri)" })
    ).not.toBeInTheDocument();
    expect(box(region, "Lintang")).toHaveValue("-8.65");
    const radius = box(region, "Radius layanan (km)");
    expect(radius).toHaveValue("5");
    await user().clear(radius);
    await user().type(radius, "3");
    await user().click(within(region).getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.setPlatformLocationAction).toHaveBeenCalledWith("s1", {
        ...LOCATION,
        service_radius_m: 3000,
      })
    );
    expect(await screen.findByText("Lokasi toko disimpan")).toBeInTheDocument();
    expect(within(region).queryByRole("button", { name: "Simpan" })).not.toBeInTheDocument();
  });

  it("fills kecamatan, kota, provinsi, kode pos and kode wilayah from one pick", async () => {
    actions.getPlatformLocationAction.mockResolvedValue(LOCATION);
    actions.setPlatformLocationAction.mockResolvedValue(ok(LOCATION));
    renderShop(<LocationCard shopId="s1" />);
    const region = await card();
    await user().click(await within(region).findByRole("button", { name: "Ubah lokasi" }));
    await user().click(within(region).getByRole("button", { name: "Ganti" }));
    await pickPlace(region, "ubud", /Ubud, Ubud/);
    expect(
      within(region).getByText("Ubud, Ubud, Kabupaten Gianyar, Bali 80571")
    ).toBeInTheDocument();
    await user().click(within(region).getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.setPlatformLocationAction).toHaveBeenCalledWith("s1", {
        ...LOCATION,
        address: {
          ...LOCATION.address,
          district: "Ubud",
          city: "Kabupaten Gianyar",
          province: "Bali",
          postal_code: "80571",
        },
        region_code: "51.03.05",
      })
    );
  });

  it("asks for a place once an address is started", async () => {
    actions.getPlatformLocationAction.mockResolvedValue(EMPTY_LOCATION);
    renderShop(<LocationCard shopId="s1" />);
    const region = await card();
    await user().click(await within(region).findByRole("button", { name: "Ubah lokasi" }));
    await user().type(box(region, "Alamat"), "Jl. Teuku Umar 1");
    expect(await within(region).findByText("Pilih kecamatan atau kelurahan")).toBeInTheDocument();
    expect(within(region).getByRole("button", { name: "Simpan" })).toBeDisabled();
    await pickPlace(region, "sesetan", /Sesetan, Denpasar Selatan/);
    await waitFor(() =>
      expect(within(region).queryByText("Pilih kecamatan atau kelurahan")).not.toBeInTheDocument()
    );
    expect(within(region).getByRole("button", { name: "Simpan" })).toBeEnabled();
  });

  it("fills both coordinates from a pasted map pair", async () => {
    actions.getPlatformLocationAction.mockResolvedValue(EMPTY_LOCATION);
    renderShop(<LocationCard shopId="s1" />);
    const region = await card();
    expect(await within(region).findByText("Lokasi toko belum diisi.")).toBeInTheDocument();
    await user().click(within(region).getByRole("button", { name: "Ubah lokasi" }));
    await user().click(box(region, "Lintang"));
    await user().paste("-6.2, 106.816666");
    await waitFor(() => expect(box(region, "Lintang")).toHaveValue("-6.2"));
    expect(box(region, "Bujur")).toHaveValue("106.816666");
  });

  it("blocks a half coordinate pair before the API", async () => {
    actions.getPlatformLocationAction.mockResolvedValue(EMPTY_LOCATION);
    renderShop(<LocationCard shopId="s1" />);
    const region = await card();
    await user().click(await within(region).findByRole("button", { name: "Ubah lokasi" }));
    await user().type(box(region, "Lintang"), "-6.2");
    expect(await within(region).findByText("Isi lintang dan bujur bersama")).toBeInTheDocument();
    expect(within(region).getByRole("button", { name: "Simpan" })).toBeDisabled();
  });

  it("cancels an edit", async () => {
    actions.getPlatformLocationAction.mockResolvedValue(LOCATION);
    renderShop(<LocationCard shopId="s1" />);
    const region = await card();
    await user().click(await within(region).findByRole("button", { name: "Ubah lokasi" }));
    await user().click(within(region).getByRole("button", { name: "Batal" }));
    expect(within(region).getByRole("button", { name: "Ubah lokasi" })).toBeInTheDocument();
  });
});

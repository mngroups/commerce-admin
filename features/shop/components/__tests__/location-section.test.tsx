import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { EMPTY_LOCATION, LOCATION } from "@/test-utils/fixtures/location";
import { renderShop } from "@/test-utils/render-shop";

const getShopLocationAction = vi.fn();
vi.mock("../../actions/location.actions", () => ({ getShopLocationAction }));

const { LocationSection } = await import("../location-section");
const { formatAddress, formatRadius } = await import("../../location-schema");

describe("LocationSection", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows the address, coordinates, region and radius read-only", async () => {
    getShopLocationAction.mockResolvedValue(LOCATION);
    renderShop(<LocationSection />);
    const region = await screen.findByRole("region", { name: "Lokasi toko" });
    expect(
      await within(region).findByText("Jl. Teuku Umar 1, Denpasar Barat, Denpasar, Bali 80113")
    ).toBeInTheDocument();
    expect(within(region).getByText("-8.650000, 115.216000")).toBeInTheDocument();
    expect(within(region).getByText("51.71.01")).toBeInTheDocument();
    expect(within(region).getByText("5 km")).toBeInTheDocument();
    expect(within(region).queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("says the team fills an empty location", async () => {
    getShopLocationAction.mockResolvedValue(EMPTY_LOCATION);
    renderShop(<LocationSection />);
    expect(
      await screen.findByText("Lokasi toko belum diisi. Tim Omza akan mengisinya.")
    ).toBeInTheDocument();
  });

  it("formats an address with a note and small radii", () => {
    expect(formatAddress({ ...LOCATION.address!, note: "Dekat pasar" })).toBe(
      "Jl. Teuku Umar 1, Denpasar Barat, Denpasar, Bali 80113 (Dekat pasar)"
    );
    expect(formatRadius(800)).toBe("800 m");
    expect(formatRadius(2500)).toBe("2,5 km");
  });
});

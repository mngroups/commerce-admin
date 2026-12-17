import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PANJER, SESETAN } from "@/test-utils/fixtures/region";
import { fail, ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";
import type { Region } from "../../schema";

const search = vi.fn();
vi.mock("../../actions/regions.actions", () => ({ searchRegionsAction: search }));

const { RegionSelect } = await import("../region-select");

const user = userEvent.setup();

/** A parent that stores the pick's postal code, as the forms do. */
function Harness({ onPick }: { onPick: (r: Region) => void }) {
  const [code, setCode] = useState("");
  return (
    <RegionSelect
      summary={null}
      postalCode={code}
      onPick={(r) => {
        setCode(r.postal_code);
        onPick(r);
      }}
    />
  );
}
const LABEL = "Kecamatan atau kelurahan";

describe("RegionSelect", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    search.mockResolvedValue(ok([SESETAN, PANJER]));
  });

  it("searches after typing stops, from two characters, and lists each place on two lines", async () => {
    renderShop(<RegionSelect summary={null} postalCode="" onPick={vi.fn()} />);
    const box = screen.getByLabelText(LABEL);
    expect(box).toHaveAttribute("placeholder", "Ketik nama kelurahan, kecamatan, atau kode pos");
    await user.type(box, "s");
    expect(screen.queryByText("Mencari…")).not.toBeInTheDocument();
    await user.type(box, "es");
    expect(screen.getByText("Mencari…")).toBeInTheDocument();
    expect(search).not.toHaveBeenCalled();
    const row = await screen.findByRole("button", { name: /Sesetan, Denpasar Selatan/ });
    expect(search).toHaveBeenCalledTimes(1);
    expect(search).toHaveBeenCalledWith("ses");
    expect(row).toHaveTextContent("Kota Denpasar, Bali · 80223");
    expect(screen.queryByText("Mencari…")).not.toBeInTheDocument();
  });

  it("hands the picked place back and shows its summary with Ganti", async () => {
    const onPick = vi.fn();
    renderShop(<Harness onPick={onPick} />);
    await user.type(screen.getByLabelText(LABEL), "sesetan");
    await user.click(await screen.findByRole("button", { name: /Sesetan, Denpasar Selatan/ }));
    expect(onPick).toHaveBeenCalledWith(SESETAN);
    expect(screen.getByText("Sesetan, Denpasar Selatan, Kota Denpasar, Bali 80223")).toBeVisible();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Ganti" }));
    expect(screen.getByLabelText(LABEL)).toHaveValue("");
  });

  it("shows a saved address as its own summary until changed, and can go back to it", async () => {
    renderShop(
      <RegionSelect
        summary="Denpasar Barat, Denpasar, Bali 80113"
        postalCode="80113"
        onPick={vi.fn()}
      />
    );
    expect(screen.getByText("Denpasar Barat, Denpasar, Bali 80113")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Ganti" }));
    await user.click(screen.getByRole("button", { name: "Batal" }));
    expect(screen.getByText("Denpasar Barat, Denpasar, Bali 80113")).toBeVisible();
  });

  it("says when nothing matches", async () => {
    search.mockResolvedValue(ok([]));
    renderShop(<RegionSelect summary={null} postalCode="" onPick={vi.fn()} />);
    await user.type(screen.getByLabelText(LABEL), "zzzz");
    expect(
      await screen.findByText("Tidak ditemukan. Coba nama kecamatan atau kode pos.")
    ).toBeInTheDocument();
  });

  it("shows the API's message when the search fails", async () => {
    search.mockResolvedValue(fail("Layanan wilayah sedang sibuk", 503));
    renderShop(<RegionSelect summary={null} postalCode="" onPick={vi.fn()} />);
    await user.type(screen.getByLabelText(LABEL), "bali");
    expect(await screen.findByRole("alert")).toHaveTextContent("Layanan wilayah sedang sibuk");
  });

  it("shows a form error under the box", () => {
    renderShop(<RegionSelect summary={null} postalCode="" error="Wajib diisi" onPick={vi.fn()} />);
    expect(screen.getByText("Wajib diisi")).toBeInTheDocument();
    expect(screen.getByLabelText(LABEL)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText(LABEL)).toHaveAttribute("maxlength", "100");
  });
});
